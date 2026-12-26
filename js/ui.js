/* Petits outils d'interface. Le texte passe toujours par textContent, jamais par innerHTML. */
(function (root) {
  'use strict';
  const EM = (root.EM = root.EM || {});
  const t = EM.i18n.t;

  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'selected') el[k] = v;
      else if (k === 'style') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
      else el.setAttribute(k, v === true ? '' : v);
    }
    append(el, kids);
    return el;
  }
  function append(el, kids) {
    for (const k of kids.flat(Infinity)) {
      if (k === null || k === undefined || k === false) continue;
      el.append(k.nodeType ? k : document.createTextNode(String(k)));
    }
  }

  const PATHS = {
    back: 'M15 5l-7 7 7 7', fwd: 'M9 5l7 7-7 7', up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6',
    plus: 'M12 5v14M5 12h14', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', check: 'M5 12.5l4.5 4.5L19 7',
    screen: 'M3 5h18v11H3zM9 20h6M12 16v4', play: 'M8 5l11 7-11 7z', close: 'M6 6l12 12M18 6L6 18'
  };
  function icon(name) {
    const NS = 'http://www.w3.org/2000/svg';
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('class', 'icon icon-' + name);
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', PATHS[name]);
    s.append(p);
    return s;
  }

  let toastTimer = 0;
  function toast(msg, action) {
    const box = document.getElementById('toast');
    box.replaceChildren(h('span', null, msg), action ? h('button', { class: 'btn small', onclick: action.run }, action.label) : '');
    box.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.remove('show'), action ? 15000 : 6000);
  }

  /* Boîte de dialogue native. Renvoie la valeur du bouton choisi, ou null si on ferme. */
  function dialog(content, buttons) {
    return new Promise((ok) => {
      const d = h('dialog', { class: 'dialog' },
        h('div', { class: 'dialog-body' }, content),
        h('div', { class: 'dialog-actions' }, buttons.map((b) =>
          h('button', { class: 'btn ' + (b.kind || ''), onclick: () => d.close(b.value) }, b.label)))
      );
      d.addEventListener('close', () => { d.remove(); ok(d.returnValue || null); });
      document.body.append(d);
      d.showModal();
    });
  }
  const confirm = (text, yes, kind) =>
    dialog(h('p', null, text), [{ label: t('cancel'), value: '' }, { label: yes, value: 'yes', kind: kind || 'danger' }]).then((v) => v === 'yes');

  function field(label, input, hint) {
    const id = 'f' + Math.random().toString(36).slice(2, 9);
    input.id = id;
    const hintEl = hint ? h('small', { id: id + 'h', class: 'hint' }, hint) : null;
    if (hint) input.setAttribute('aria-describedby', id + 'h');
    return h('div', { class: 'field' }, h('label', { for: id }, label), input, hintEl);
  }
  function select(value, options, onchange, props) {
    return h('select', Object.assign({ onchange: (e) => onchange(e.target.value) }, props),
      options.map(([v, label]) => h('option', { value: v, selected: String(v) === String(value) }, label)));
  }
  const range = (n) => Array.from({ length: n }, (_, i) => i + 1);

  function pickFile(accept, multiple) {
    return new Promise((ok) => {
      const i = h('input', { type: 'file', accept, multiple, hidden: true });
      i.addEventListener('change', () => { ok(Array.from(i.files)); i.remove(); });
      i.addEventListener('cancel', () => { ok([]); i.remove(); });
      document.body.append(i);
      i.click();
    });
  }
  function download(name, text) {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = h('a', { href: url, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  const fileName = (s) => (s || 'lecon').replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'lecon';

  const MAX_SIDE = 1600;
  /* Réduit une image à une taille utile pour la projection et renvoie une data URL. */
  async function shrinkImage(blob) {
    const bmp = await createImageBitmap(blob);
    const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * k));
    c.height = Math.max(1, Math.round(bmp.height * k));
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; // le JPEG n'a pas de transparence
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    return c.toDataURL('image/jpeg', 0.86);
  }

  EM.ui = { h, icon, toast, dialog, confirm, field, select, range, pickFile, download, fileName, shrinkImage };
})(self);
