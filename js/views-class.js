/* Pupitre de l'enseignant, fenêtre élèves, cahier journal. */
(function (root) {
  'use strict';
  const EM = root.EM;
  const { h, icon, toast, field } = EM.ui;
  const { t, formatDate } = EM.i18n;
  const M = EM.model;
  const C = EM.calendar;
  EM.views = EM.views || {};
  const TAG = 'edu-mama-projector';

  /* ---------- Fenêtre élèves ----------
   * Elle ne reçoit que ce qui doit être vu : jamais les notes, ni la réponse avant qu'elle soit révélée. */
  EM.projector = {
    start() {
      document.documentElement.classList.add('projector');
      const stage = h('div', { class: 'stage full' });
      const hint = h('p', { class: 'projector-hint' }, t('projectorWait'));
      document.getElementById('app').replaceChildren(stage, hint);
      document.title = 'Edu-Mama';
      const desk = root.opener;
      const tell = (m) => { if (desk && !desk.closed) desk.postMessage(Object.assign({ tag: TAG }, m), '*'); };
      root.addEventListener('message', (e) => {
        if (e.source !== desk || !e.data || e.data.tag !== TAG) return;
        if (e.data.bye) { root.close(); return; }
        if (!document.fullscreenElement) hint.textContent = e.data.hint;
        document.documentElement.dir = e.data.view.lang === 'ar' ? 'rtl' : 'ltr';
        stage.classList.toggle('black', e.data.black);
        EM.slide.mount(stage, e.data.view);
      });
      document.addEventListener('fullscreenchange', () => { hint.hidden = Boolean(document.fullscreenElement); keepAwake(); });
      document.addEventListener('click', () => {
        if (document.fullscreenElement) tell({ key: 'Next' });
        else document.documentElement.requestFullscreen().catch(() => tell({ key: 'Next' }));
      });
      document.addEventListener('keydown', (e) => { if (isKey(e)) { e.preventDefault(); tell({ key: e.key }); } });
      tell({ ready: true });
    }
  };
  const KEYS = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'b', 'B', '.'];
  const isKey = (e) => KEYS.includes(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey;
  function keepAwake() { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {}); }
  const clock = (ms) => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  /* ---------- Pupitre ---------- */
  EM.views.cockpit = function (main, id, date) {
    const app = EM.app;
    const l = app.lesson(id);
    if (!l || !l.slides.length) { app.go('#/'); return; }
    const day = C.isYmd(date) ? date : C.today();
    const slides = M.sortSlides(l.slides);
    const size = app.state.settings.profile.classSize;
    const run = { i: 0, reveal: false, black: false, drawn: [], checks: new Map(), start: Date.now(), spent: {}, tick: Date.now() };
    let win = null;
    let overlay = null;

    const stage = h('div', { class: 'stage' });
    const nextStage = h('div', { class: 'stage' });
    const nextLabel = h('h3');
    const notes = h('div', { class: 'desk-notes' });
    const bar = h('div', { class: 'desk-bar' });
    const tools = h('div', { class: 'desk-tools' });
    const checkBox = h('div', { class: 'desk-check' });
    const phases = h('ol', { class: 'desk-phases' });
    const time = h('strong', { class: 'desk-time', title: t('elapsed') });
    const screenBtn = h('button', { class: 'btn primary', onclick: openWindow });

    /* La réponse non révélée est retirée avant l'envoi, pas seulement masquée. */
    async function publicView() {
      const s = slides[run.i];
      return {
        lang: l.lang, reveal: run.reveal, image: await app.media(s.image),
        slide: { phase: s.phase, title: s.title, body: s.body, answer: s.answer ? (run.reveal ? s.answer : '?') : '' }
      };
    }
    let seq = 0;
    async function show() {
      const n = ++seq;
      const s = slides[run.i];
      const view = await publicView();
      if (n !== seq) return;
      EM.slide.mount(stage, view);
      stage.classList.toggle('black', run.black);
      if (win && !win.closed) win.postMessage({ tag: TAG, view, black: run.black, hint: t('projectorDrag') }, '*');
      if (overlay) { EM.slide.mount(overlay.stage, view); overlay.stage.classList.toggle('black', run.black); }
      const nx = slides[run.i + 1];
      nextLabel.textContent = nx ? t('upNext') : t('lastSlide');
      nextStage.hidden = !nx;
      if (nx) EM.slide.mount(nextStage, { slide: nx, lang: l.lang, image: await app.media(nx.image), reveal: false });
      if (n !== seq) return;
      notes.replaceChildren(h('h3', null, t('notes')),
        s.notes ? h('p', { dir: 'auto' }, EM.slide.inline(s.notes)) : h('p', { class: 'hint' }, t('noNotes')),
        s.answer && !run.reveal ? h('p', { class: 'desk-answer', dir: 'auto' }, EM.slide.inline(s.answer)) : '');
      drawTools();
      drawCheck();
      drawPhases();
    }
    function goTo(i) {
      run.i = Math.max(0, Math.min(slides.length - 1, i));
      run.reveal = false;
      run.black = false;
      show();
    }
    function forward() {
      if (run.black) { run.black = false; show(); return; }
      if (slides[run.i].answer && !run.reveal) { run.reveal = true; show(); return; }
      if (run.i < slides.length - 1) goTo(run.i + 1);
    }
    function backward() {
      if (run.reveal) { run.reveal = false; show(); } else if (run.i > 0) goTo(run.i - 1);
    }
    function onKey(key) {
      const rtl = l.lang === 'ar'; // dans une leçon en arabe, avancer c'est aller vers la gauche
      if (['PageDown', ' ', 'ArrowDown', 'Next', rtl ? 'ArrowLeft' : 'ArrowRight'].includes(key)) forward();
      else if (['PageUp', 'ArrowUp', rtl ? 'ArrowRight' : 'ArrowLeft'].includes(key)) backward();
      else if (['b', 'B', '.'].includes(key)) { run.black = !run.black; show(); }
    }

    function drawTools() {
      const s = slides[run.i];
      const last = run.i === slides.length - 1;
      tools.replaceChildren(
        h('button', { class: 'btn', disabled: run.i === 0 && !run.reveal, onclick: backward }, icon('back'), t('prev')),
        s.answer ? h('button', { class: 'btn', onclick: () => { run.reveal = !run.reveal; show(); } }, t(run.reveal ? 'hideAnswer' : 'reveal')) : '',
        h('button', { class: 'btn' + (run.black ? ' on' : ''), 'aria-pressed': String(run.black), onclick: () => onKey('b') }, t(run.black ? 'unblack' : 'black')),
        h('span', { class: 'desk-count' }, h('bdi', null, (run.i + 1) + ' / ' + slides.length)),
        last ? h('button', { class: 'btn primary', onclick: finish }, t('finish'))
          : h('button', { class: 'btn primary', onclick: () => goTo(run.i + 1) }, t('next'), icon('fwd')));
    }

    const pupil = h('strong', { class: 'pupil', role: 'status' });
    const pupilCount = h('small', { class: 'hint' });
    const pickBtn = h('button', { class: 'btn', onclick: () => {
      const r = M.drawPupil(size, run.drawn);
      run.drawn = r.drawn;
      pupil.textContent = t('pupilN', { n: r.n });
      pupilCount.textContent = t('pickedOf', { n: r.drawn.length, total: size });
    } }, t('pickPupil'));

    function drawCheck() {
      const s = slides[run.i];
      checkBox.hidden = !s.check;
      if (!s.check) return;
      const old = run.checks.get(s.id);
      const input = h('input', { type: 'number', min: 0, max: size, inputmode: 'numeric', value: old ? old.ok : '', 'aria-label': t('check') });
      const out = h('div', { class: 'advice', role: 'status' });
      const result = () => {
        const c = run.checks.get(s.id);
        const a = c && M.advise(c.ok, c.total, l.threshold);
        if (!a) { out.replaceChildren(); return; }
        const target = a.step === 'advance' ? -1 : slides.findIndex((x) => x.phase === a.step);
        out.className = 'advice ' + a.step;
        out.replaceChildren(h('strong', null, a.pct + ' %'), h('span', null, t('advise_' + a.step)),
          target >= 0 && target !== run.i ? h('button', { class: 'btn small', onclick: () => goTo(target) }, t('goBackTo', { phase: t('phase_' + a.step) })) : '');
      };
      checkBox.replaceChildren(h('h3', null, t('check')),
        h('form', { class: 'row tight', onsubmit: (e) => {
          e.preventDefault();
          if (input.value === '') return;
          const ok = Math.max(0, Math.min(size, Math.round(Number(input.value))));
          input.value = ok;
          run.checks.set(s.id, { slideId: s.id, title: s.title || t('slideN', { n: run.i + 1 }), ok, total: size });
          result();
        } }, input, h('span', null, t('checkOf', { total: size })), h('button', { class: 'btn' }, t('saveCheck'))), out);
      result();
    }

    function drawPhases() {
      const cur = slides[run.i].phase;
      phases.replaceChildren(...M.phaseMinutes(l).filter((p) => slides.some((s) => s.phase === p.id)).map((p) => {
        const spent = run.spent[p.id] || 0;
        const over = p.minutes > 0 && spent > p.minutes * 60000;
        return h('li', { class: (p.id === cur ? 'on' : '') + (over ? ' over' : '') },
          h('button', { onclick: () => goTo(slides.findIndex((s) => s.phase === p.id)), 'aria-label': t('phaseTime', { phase: t('phase_' + p.id), spent: clock(spent), planned: p.minutes }) },
            h('span', null, t('phase_' + p.id)), h('bdi', null, clock(spent) + ' / ' + p.minutes),
            h('i', { style: { '--p': Math.min(1, p.minutes ? spent / (p.minutes * 60000) : 0) } })));
      }));
    }
    function drawScreenBtn() {
      const on = win && !win.closed;
      screenBtn.replaceChildren(icon('screen'), t(on ? 'projectorOn' : 'openProjector'));
      screenBtn.classList.toggle('primary', !on);
    }
    function tick() {
      const now = Date.now();
      const p = slides[run.i].phase;
      run.spent[p] = (run.spent[p] || 0) + (now - run.tick);
      run.tick = now;
      time.textContent = clock(now - run.start);
      drawScreenBtn();
      // Ne pas redessiner sous le doigt ou le focus du clavier.
      if (!phases.contains(document.activeElement)) drawPhases();
    }

    function openWindow() {
      if (win && !win.closed) { win.focus(); return; }
      win = root.open(location.href.split('#')[0] + '#/projeter', 'edu-mama-eleves', 'popup,width=1100,height=640');
      if (!win) toast(t('popupBlocked'));
      drawScreenBtn();
    }
    async function here() {
      const box = h('div', { class: 'overlay' });
      overlay = { box, stage: h('div', { class: 'stage full' }) };
      box.append(overlay.stage, h('button', { class: 'overlay-exit btn icon-only', 'aria-label': t('close'), onclick: (e) => { e.stopPropagation(); closeOverlay(); } }, icon('close')));
      box.addEventListener('click', forward);
      document.body.append(box);
      keepAwake();
      show();
      try { await box.requestFullscreen(); } catch (e) { /* plein écran refusé : la page entière suffit */ }
    }
    function closeOverlay() {
      if (!overlay) return;
      overlay.box.remove();
      overlay = null;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    }

    const onMessage = (e) => {
      if (!win || e.source !== win || !e.data || e.data.tag !== TAG) return;
      if (e.data.ready) show();
      else if (e.data.key) onKey(e.data.key);
    };
    const onDown = (e) => {
      if (document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape' && overlay) { closeOverlay(); return; }
      const el = e.target;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      if (e.key === ' ' && el.tagName === 'BUTTON') return; // l'espace active le bouton
      if (isKey(e)) { e.preventDefault(); onKey(e.key); }
    };
    const onFull = () => { if (!document.fullscreenElement && overlay) closeOverlay(); };
    root.addEventListener('message', onMessage);
    document.addEventListener('keydown', onDown);
    document.addEventListener('fullscreenchange', onFull);
    const timer = setInterval(tick, 1000);
    const end = () => {
      clearInterval(timer);
      root.removeEventListener('message', onMessage);
      document.removeEventListener('keydown', onDown);
      document.removeEventListener('fullscreenchange', onFull);
      closeOverlay();
      if (win && !win.closed) win.postMessage({ tag: TAG, bye: true }, '*');
    };
    app.onLeave(end);
    app.guard(() => EM.ui.confirm(t('leaveQuestion'), t('leave')));

    async function finish() {
      const minutes = Math.max(1, Math.round((Date.now() - run.start) / 60000));
      const logId = day + '|' + l.id;
      const old = app.state.logs.find((x) => x.id === logId);
      const remark = h('textarea', { rows: 4, dir: 'auto', placeholder: t('remarkHint'), value: old ? old.remark : '' });
      const v = await EM.ui.dialog([
        h('h2', null, t('finishTitle')),
        h('p', null, t('finishText', { date: formatDate(day) })),
        h('p', null, h('strong', null, t('didMinutes', { n: minutes }))),
        field(t('remark'), remark)
      ], [{ label: t('cancel'), value: '' }, { label: t('saveToJournal'), value: 'save', kind: 'primary' }]);
      if (v !== 'save') return;
      const ok = await app.saveLog({ id: logId, date: day, lessonId: l.id, title: EM.lessonTitle(l), subject: l.subject, level: l.level, minutes, remark: remark.value, checks: Array.from(run.checks.values()) });
      if (!ok) return;
      app.guard(null);
      app.go('#/journal/' + day);
    }

    bar.append(
      h('a', { class: 'btn', href: '#/' }, t('leave')),
      h('div', { class: 'desk-title' }, h('h1', { dir: 'auto' }, EM.lessonTitle(l)), h('small', null, l.level + ' · ' + t('s_' + l.subject))),
      time, h('button', { class: 'btn', onclick: here }, t('projectHere')), screenBtn);
    main.append(bar, phases,
      h('div', { class: 'desk' },
        h('div', { class: 'desk-main' }, stage, tools, h('p', { class: 'hint keys' }, t('keysHint'))),
        h('aside', null, checkBox, notes, h('div', { class: 'desk-pick' }, pickBtn, pupil, pupilCount), h('div', { class: 'desk-next' }, nextLabel, nextStage))));
    tick();
    show();
  };

  /* ---------- Cahier journal ---------- */
  let mode = 'day';
  EM.views.journal = function (main, arg) {
    const app = EM.app;
    const st = app.state;
    const cal = st.settings.calendar;
    const date = C.isYmd(arg) ? arg : st.date;
    const info = app.position(date);
    const p = st.settings.profile;
    const to = (d) => app.go('#/journal/' + d);
    const monday = C.addDays(date, -((C.weekday(date) + 6) % 7));
    const dates = mode === 'day' ? [date] : range6(monday);
    const jump = (dir) => {
      if (mode === 'week') return C.addDays(monday, 7 * dir);
      const n = C.nextClass(cal, date, dir, st.schedule);
      return n ? n.date : null;
    };
    const arrow = (dir) => { const d = jump(dir); return h('button', { class: 'btn icon-only', disabled: !d, 'aria-label': t(dir < 0 ? 'prevDay' : 'nextDay'), onclick: () => to(d) }, icon(dir < 0 ? 'back' : 'fwd')); };

    const pages = dates.map((d) => ({ d, info: app.position(d), rows: rowsFor(d) })).filter((x) => mode === 'day' || x.rows.length);
    main.append(
      h('div', { class: 'page-head no-print' }, h('h1', null, t('navJournal')),
        h('div', { class: 'row' },
          h('div', { class: 'switch', role: 'group' }, ['day', 'week'].map((m) => h('button', { 'aria-pressed': String(mode === m), onclick: () => { mode = m; app.render(); } }, t(m === 'day' ? 'journalDay' : 'journalWeek')))),
          arrow(-1), h('input', { type: 'date', value: date, 'aria-label': t('date'), onchange: (e) => { if (C.isYmd(e.target.value)) to(e.target.value); } }), arrow(1),
          h('button', { class: 'btn primary', disabled: !pages.some((x) => x.rows.length), onclick: () => root.print() }, t('print')))),
      ...(pages.length ? pages.map(page) : [h('div', { class: 'empty' }, h('p', null, t('wholeWeekEmpty')))]));

    function range6(m) { return [0, 1, 2, 3, 4, 5].map((n) => C.addDays(m, n)); }

    /* Prévu ce jour-là + réellement fait ce jour-là, sans doublon. */
    function rowsFor(d) {
      const pos = app.position(d).pos;
      const logs = st.logs.filter((g) => g.date === d);
      const planned = pos ? M.lessonsFor(st.lessons, { pos, level: p.level }) : [];
      const rows = planned.map((l) => ({ l, log: logs.find((g) => g.lessonId === l.id) }));
      for (const g of logs) if (!planned.some((l) => l.id === g.lessonId)) rows.push({ l: app.lesson(g.lessonId), log: g });
      return rows;
    }
    function page({ d, info: i, rows }) {
      return h('section', { class: 'journal' },
        h('header', null,
          h('div', null, h('h2', null, formatDate(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })), h('p', null, i.pos ? t('posLong', i.pos) : EM.closedLabel(i))),
          h('dl', null, [['teacher', p.name], ['school', p.school], ['className', p.className || p.level]].map(([k, v]) => h('div', null, h('dt', null, t(k)), h('dd', { dir: 'auto' }, v || '…………'))))),
        rows.length ? h('table', null,
          h('thead', null, h('tr', null, ['colSubject', 'colContent', 'colSteps', 'colResult'].map((k) => h('th', { scope: 'col' }, t(k))))),
          h('tbody', null, rows.map((r) => row(d, r)))) : h('p', { class: 'hint' }, t('journalEmpty')),
        rows.length ? h('p', { class: 'visa' }, t('visa') + ' :') : '');
    }
    function row(d, { l, log }) {
      const src = log || l;
      const remark = h('textarea', { rows: 2, dir: 'auto', value: log ? log.remark : '', placeholder: t('remarkHint'), 'aria-label': t('remark') + ' : ' + (l ? EM.lessonTitle(l) : log.title) });
      const printed = h('p', { class: 'remark-print', dir: 'auto' }, log ? log.remark : '');
      remark.addEventListener('input', () => { printed.textContent = remark.value; });
      remark.addEventListener('change', () => {
        log = log || { id: d + '|' + l.id, date: d, lessonId: l.id, title: EM.lessonTitle(l), subject: l.subject, level: l.level, minutes: 0, checks: [] };
        log.remark = remark.value;
        app.saveLog(log);
      });
      return h('tr', null,
        h('td', { 'data-label': t('colSubject') }, EM.subjectTag(src.subject), h('small', null, src.level)),
        h('td', { 'data-label': t('colContent') }, h('strong', { dir: 'auto' }, l ? EM.lessonTitle(l) : log.title), l && l.objective && h('p', { dir: 'auto' }, l.objective), l && l.materials && h('p', { dir: 'auto', class: 'hint' }, t('materials') + ' : ' + l.materials)),
        h('td', { 'data-label': t('colSteps') }, l && h('ul', null, M.phaseMinutes(l).filter((x) => l.slides.some((s) => s.phase === x.id)).map((x) => h('li', null, t('phase_' + x.id), ' ', h('small', null, x.minutes + ' ' + t('minutes')))))),
        h('td', { 'data-label': t('colResult') },
          h('p', null, log && log.minutes ? t('didMinutes', { n: log.minutes }) : t('planned')),
          log && log.checks.length ? h('ul', null, log.checks.map((c) => h('li', null, h('span', { dir: 'auto' }, EM.slide.inline(c.title)), ' : ', t('checkResult', { pct: c.total ? Math.floor((c.ok * 100) / c.total) : 0, ok: c.ok, total: c.total })))) : '',
          remark, printed));
    }
  };
})(self);
