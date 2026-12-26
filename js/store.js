/* Stockage local (IndexedDB). Aucune donnée ne quitte l'appareil. */
(function (root) {
  'use strict';
  const EM = (root.EM = root.EM || {});
  const STORES = ['lessons', 'logs', 'media', 'kv'];
  let db = null;
  let memory = null; // repli si le navigateur interdit IndexedDB

  const wrap = (req) => new Promise((ok, ko) => { req.onsuccess = () => ok(req.result); req.onerror = () => ko(req.error); });

  async function open() {
    try {
      const req = root.indexedDB.open('edu-mama', 1);
      req.onupgradeneeded = () => STORES.forEach((s) => req.result.createObjectStore(s));
      db = await wrap(req);
      db.onversionchange = () => db.close();
      return true;
    } catch (e) {
      memory = Object.fromEntries(STORES.map((s) => [s, new Map()]));
      return false;
    }
  }
  const copy = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

  async function get(store, key) {
    if (memory) return copy(memory[store].get(key));
    return wrap(db.transaction(store).objectStore(store).get(key));
  }
  async function all(store) {
    if (memory) return Array.from(memory[store].values(), copy);
    return wrap(db.transaction(store).objectStore(store).getAll());
  }
  async function keys(store) {
    if (memory) return Array.from(memory[store].keys());
    return wrap(db.transaction(store).objectStore(store).getAllKeys());
  }

  /* Écrit plusieurs changements d'un bloc : tout passe, ou rien.
   * ops : [{ store, put: [clé, valeur] } | { store, del: clé } | { store, clear: true }] */
  function write(ops) {
    if (memory) {
      for (const o of ops) {
        if (o.clear) memory[o.store].clear();
        if (o.put) memory[o.store].set(o.put[0], copy(o.put[1]));
        if ('del' in o) memory[o.store].delete(o.del);
      }
      return Promise.resolve();
    }
    return new Promise((ok, ko) => {
      const tx = db.transaction(Array.from(new Set(ops.map((o) => o.store))), 'readwrite');
      tx.oncomplete = () => ok();
      tx.onerror = tx.onabort = () => ko(tx.error || new Error('write'));
      for (const o of ops) {
        const s = tx.objectStore(o.store);
        if (o.clear) s.clear();
        if (o.put) s.put(o.put[1], o.put[0]);
        if ('del' in o) s.delete(o.del);
      }
    });
  }

  EM.store = { open, get, all, keys, write };
})(typeof self !== 'undefined' ? self : globalThis);
