/* Lecture d'un .pptx dans le navigateur, sans bibliothèque ni envoi à un serveur.
 * On récupère le texte, les notes et la première image de chaque diapositive.
 * La mise en page et les animations ne sont pas reprises. */
(function (root) {
  'use strict';
  const EM = (root.EM = root.EM || {});
  const MAX_ENTRY = 60 * 1024 * 1024; // garde-fou contre une archive piégée

  function readDirectory(buf) {
    const v = new DataView(buf);
    let e = buf.byteLength - 22;
    const stop = Math.max(0, e - 65535);
    while (e >= stop && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < stop || e < 0) throw new Error('notZip');
    const count = v.getUint16(e + 10, true);
    let p = v.getUint32(e + 16, true);
    const dec = new TextDecoder();
    const files = new Map();
    for (let i = 0; i < count; i++) {
      if (v.getUint32(p, true) !== 0x02014b50) throw new Error('notZip');
      const nameLen = v.getUint16(p + 28, true);
      files.set(dec.decode(new Uint8Array(buf, p + 46, nameLen)), {
        method: v.getUint16(p + 10, true), packed: v.getUint32(p + 20, true),
        size: v.getUint32(p + 24, true), offset: v.getUint32(p + 42, true)
      });
      p += 46 + nameLen + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return files;
  }

  async function readEntry(buf, f) {
    if (f.size > MAX_ENTRY) throw new Error('tooBig');
    const v = new DataView(buf);
    const start = f.offset + 30 + v.getUint16(f.offset + 26, true) + v.getUint16(f.offset + 28, true);
    const bytes = new Uint8Array(buf, start, f.packed);
    if (f.method === 0) return bytes;
    if (f.method !== 8) throw new Error('notZip');
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    const chunks = [];
    let n = 0;
    for (;;) {
      const r = await reader.read();
      if (r.done) break;
      n += r.value.length;
      if (n > MAX_ENTRY) { reader.cancel(); throw new Error('tooBig'); }
      chunks.push(r.value);
    }
    const out = new Uint8Array(n);
    let o = 0;
    for (const c of chunks) { out.set(c, o); o += c.length; }
    return out;
  }

  const byName = (node, name) => Array.from(node.getElementsByTagNameNS('*', name));
  const paragraphs = (node) =>
    byName(node, 'p').map((p) => byName(p, 't').map((t) => t.textContent).join('').trim()).filter(Boolean);

  function resolvePath(base, target) {
    if (target[0] === '/') return target.slice(1);
    const parts = base.split('/').slice(0, -1);
    for (const s of target.split('/')) {
      if (s === '..') parts.pop();
      else if (s !== '.') parts.push(s);
    }
    return parts.join('/');
  }

  async function parse(buf) {
    const files = readDirectory(buf);
    const text = async (n) => (files.has(n) ? new TextDecoder().decode(await readEntry(buf, files.get(n))) : null);
    const xml = async (n) => {
      const t = await text(n);
      return t === null ? null : new DOMParser().parseFromString(t, 'application/xml');
    };
    const rels = async (n) => {
      const doc = await xml(n.replace(/([^/]+)$/, '_rels/$1.rels'));
      return doc ? byName(doc, 'Relationship').map((r) => ({
        id: r.getAttribute('Id'), type: (r.getAttribute('Type') || '').split('/').pop(),
        path: r.getAttribute('TargetMode') === 'External' ? null : resolvePath(n, r.getAttribute('Target') || '')
      })) : [];
    };
    // L'ordre réel est celui de presentation.xml, pas celui des noms de fichiers.
    const pres = await xml('ppt/presentation.xml');
    if (!pres) throw new Error('notPptx');
    const presRels = await rels('ppt/presentation.xml');
    const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const order = byName(pres, 'sldId').map((s) => (presRels.find((r) => r.id === s.getAttributeNS(R, 'id')) || {}).path).filter(Boolean);

    const slides = [];
    for (const path of order) {
      const doc = await xml(path);
      if (!doc) continue;
      let title = '';
      const body = [];
      for (const sp of byName(doc, 'sp')) {
        const ph = byName(sp, 'ph')[0];
        const type = ph ? ph.getAttribute('type') || 'body' : 'body';
        if (['sldNum', 'dt', 'ftr'].includes(type)) continue;
        const lines = paragraphs(sp);
        if (!title && (type === 'title' || type === 'ctrTitle')) title = lines.join(' ');
        else body.push(...lines);
      }
      for (const row of byName(doc, 'tr')) {
        body.push(byName(row, 'tc').map((c) => paragraphs(c).join(' ')).join(' | '));
      }
      if (!title && body.length > 1) title = body.shift();
      const rs = await rels(path);
      const notesRel = rs.find((r) => r.type === 'notesSlide' && r.path);
      const notesDoc = notesRel ? await xml(notesRel.path) : null;
      const notes = notesDoc ? byName(notesDoc, 'sp')
        .filter((sp) => { const ph = byName(sp, 'ph')[0]; return ph && ph.getAttribute('type') === 'body'; })
        .flatMap(paragraphs).join('\n') : '';
      const blip = byName(doc, 'blip')[0];
      const rel = blip && rs.find((r) => r.id === blip.getAttributeNS(R, 'embed'));
      let image = null;
      if (rel && rel.path && files.has(rel.path)) {
        const ext = rel.path.split('.').pop().toLowerCase();
        const mime = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' }[ext];
        if (mime) image = new Blob([await readEntry(buf, files.get(rel.path))], { type: mime });
      }
      slides.push({ title, body: body.join('\n'), notes, image });
    }
    return slides;
  }

  EM.pptx = { parse, resolvePath };
  if (typeof module !== 'undefined' && module.exports) module.exports = EM.pptx;
})(typeof self !== 'undefined' ? self : globalThis);
