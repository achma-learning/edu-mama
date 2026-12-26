/* Rendu d'une diapositive. Le même code sert à l'aperçu, au pupitre et à la fenêtre élèves :
 * les tailles sont exprimées en fraction de la largeur, donc l'aperçu est fidèle. */
(function (root) {
  'use strict';
  const EM = (root.EM = root.EM || {});
  const { h } = EM.ui;

  function inline(text) {
    return EM.model.splitMath(text).map((p) => (p.math ? h('bdi', { dir: 'ltr', class: 'math' }, bold(p.math)) : bold(p.text)));
  }
  function bold(text) {
    return text.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((p) =>
      p.length > 4 && p.startsWith('**') && p.endsWith('**') ? h('strong', null, p.slice(2, -2)) : p);
  }
  function rich(text) {
    const out = [];
    let list = null;
    for (const raw of (text || '').split('\n')) {
      const line = raw.trim();
      const m = /^[-•]\s+(.*)$/.exec(line);
      if (m) {
        if (!list) { list = h('ul'); out.push(list); }
        list.append(h('li', null, inline(m[1])));
      } else {
        list = null;
        if (line) out.push(h('p', null, inline(line)));
      }
    }
    return out;
  }

  /* view : { slide, lang, image (data URL), reveal } */
  function render(view) {
    const s = view.slide;
    const phases = EM.model.PHASE_IDS;
    const text = Boolean(s.title || s.body || s.answer);
    return h('div', { class: 'slide' + (view.image ? (text ? ' with-image' : ' only-image') : ''), lang: view.lang, dir: view.lang === 'ar' ? 'rtl' : 'ltr' },
      h('div', { class: 'slide-phase' },
        h('span', null, EM.i18n.t('say_' + s.phase, null, view.lang)),
        h('i', { class: 'slide-steps', 'aria-hidden': 'true' }, phases.map((p) => h('b', { class: p === s.phase ? 'on' : '' })))),
      h('div', { class: 'slide-main' },
        text && h('div', { class: 'slide-text' },
          s.title && h('h2', null, inline(s.title)),
          rich(s.body),
          s.answer && h('div', { class: 'slide-answer' + (view.reveal ? ' shown' : '') }, view.reveal ? rich(s.answer) : h('p', null, '?'))),
        view.image && h('img', { src: view.image, alt: '' })));
  }

  /* Réduit le texte jusqu'à ce qu'il tienne : une diapositive ne défile jamais. */
  function fit(el) {
    const box = el.querySelector('.slide-text');
    if (!box) return;
    let k = 1;
    el.style.setProperty('--k', k);
    while (k > 0.3 && (box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1)) {
      k -= 0.05;
      el.style.setProperty('--k', k.toFixed(2));
    }
  }

  function mount(host, view) {
    const el = render(view);
    host.replaceChildren(el);
    fit(el);
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => el.isConnected && fit(el));
    return el;
  }
  EM.slide = { mount, inline };
})(self);
