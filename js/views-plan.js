/* Aujourd'hui, Mes leçons, Éditeur. */
(function (root) {
  'use strict';
  const EM = root.EM;
  const { h, icon, toast, field, select, range } = EM.ui;
  const { t, formatDate } = EM.i18n;
  const M = EM.model;
  const C = EM.calendar;
  EM.views = EM.views || {};

  const levelOptions = () => M.LEVELS.map((l) => [l, l]);
  const subjectOptions = () => M.SUBJECTS.map((s) => [s, t('s_' + s)]);
  const lessonTitle = (l) => l.title || t('untitled');
  EM.lessonTitle = lessonTitle;

  function subjectTag(s) { return h('span', { class: 'subject s-' + s }, t('s_' + s)); }
  EM.subjectTag = subjectTag;

  /* ---------- Aujourd'hui ---------- */
  EM.views.today = function (main) {
    const app = EM.app;
    const st = app.state;
    const cal = st.settings.calendar;
    const info = app.position(st.date);
    const level = st.settings.profile.level;
    const isToday = st.date === C.today();
    const go = (d) => { st.date = d; app.render(); };
    const step = (dir) => {
      const n = C.nextClass(cal, st.date, dir, st.schedule);
      return h('button', { class: 'btn icon-only', disabled: !n, 'aria-label': t(dir < 0 ? 'prevDay' : 'nextDay'), title: t(dir < 0 ? 'prevDay' : 'nextDay'), onclick: () => go(n.date) }, icon(dir < 0 ? 'back' : 'fwd'));
    };

    main.append(h('div', { class: 'day-head' },
      h('div', null,
        h('h1', null, formatDate(st.date)),
        h('p', { class: 'where' }, info.pos ? t('posLong', info.pos) : closedLabel(info))),
      h('div', { class: 'day-tools' },
        !isToday && h('button', { class: 'btn', onclick: () => go(C.today()) }, t('goToday')),
        step(-1), step(1),
        h('div', { class: 'inline-field' }, h('label', { for: 'dayLevel' }, t('level')),
          select(level, levelOptions(), (v) => { st.settings.profile.level = v; app.saveSettings(); app.render(); }, { id: 'dayLevel' })))));

    const ref = info.pos || (info.next && info.next.pos);
    if (ref) main.append(weekStrip(ref, info.pos ? st.date : null, level, go));

    if (!info.pos) {
      main.append(h('div', { class: 'empty' },
        h('p', null, info.next ? t('nextClass', { date: formatDate(info.next.date) }) : t('noNextClass')),
        info.next && h('button', { class: 'btn primary', onclick: () => go(info.next.date) }, t('goNextClass', { date: formatDate(info.next.date) }))));
      return;
    }

    const lessons = M.lessonsFor(st.lessons, { pos: info.pos, level });
    const create = async () => {
      const l = app.newLessonAt(info.pos);
      if (await app.saveLesson(l)) app.go('#/lecon/' + l.id);
    };
    if (!lessons.length) {
      main.append(h('div', { class: 'empty' },
        h('p', null, t('emptyDay', { level })),
        h('div', { class: 'row' },
          h('button', { class: 'btn primary', onclick: create }, t('prepare')),
          !st.lessons.length && h('button', { class: 'btn', onclick: async () => {
            for (const l of EM.samples.build(info.pos, level)) await app.saveLesson(l);
            app.render();
            toast(t('samplesLoaded'));
          } }, t('loadSamples')))));
      return;
    }
    main.append(h('ol', { class: 'sheet' }, lessons.map((l) => {
      const done = st.logs.some((g) => g.date === st.date && g.lessonId === l.id && g.minutes > 0);
      return h('li', { class: 'sheet-row' },
        h('div', { class: 'margin' }, h('strong', null, M.totalMinutes(l)), ' ', t('minutes')),
        h('div', { class: 'sheet-body' },
          h('div', { class: 'sheet-tags' }, subjectTag(l.subject), done && h('span', { class: 'done' }, icon('check'), t('done'))),
          h('h2', { dir: 'auto' }, lessonTitle(l)),
          l.objective && h('p', { dir: 'auto' }, l.objective)),
        h('div', { class: 'sheet-actions' },
          h('a', { class: 'btn', href: '#/lecon/' + l.id }, t('edit')),
          h('a', { class: 'btn primary', href: '#/classe/' + l.id + '/' + st.date }, icon('play'), t('teach'))));
    })), h('button', { class: 'btn quiet', onclick: create }, icon('plus'), t('addLesson')));
  };

  function closedLabel(info) {
    if (info.type === 'holiday') {
      const x = info.holiday;
      return t('holiday') + ' : ' + (x[EM.i18n.lang] || x.fr || x.ar) + (x.estimated ? ' (' + t('estimated') + ')' : '');
    }
    return t(info.type);
  }
  EM.closedLabel = closedLabel;

  function weekStrip(ref, current, level, go) {
    const st = EM.app.state;
    return h('div', { class: 'week', role: 'group', 'aria-label': t('week') + ' ' + ref.week },
      C.weekDates(st.settings.calendar, ref.period, ref.week, st.schedule).map((d) => {
        const n = M.lessonsFor(st.lessons, { level, pos: { period: ref.period, week: ref.week, day: d.day } }).length;
        return h('button', {
          class: 'week-day' + (d.date === current ? ' on' : '') + (d.lost ? ' lost' : ''),
          disabled: !d.date, 'aria-current': d.date === current ? 'date' : null, onclick: () => go(d.date)
        },
        h('span', null, d.date ? formatDate(d.date, { weekday: 'short', day: 'numeric' }) : t('day') + ' ' + d.day),
        h('small', null, d.lost ? t('holidayLost') : n ? EM.i18n.countLessons(n) : '–'));
      }));
  }

  /* ---------- Mes leçons ---------- */
  const filter = { q: '', level: '', subject: '' };
  EM.views.lessons = function (main) {
    const app = EM.app;
    const st = app.state;
    const here = () => { const i = app.position(st.date); return i.pos || (i.next && i.next.pos) || { period: 1, week: 1, day: 1 }; };
    const list = h('div');

    const draw = () => {
      const found = M.lessonsFor(st.lessons, filter);
      list.replaceChildren(
        !st.lessons.length ? h('div', { class: 'empty' }, h('p', null, t('noLessons')), h('p', { class: 'hint' }, t('importHint')))
        : !found.length ? h('div', { class: 'empty' }, h('p', null, t('noMatch')),
          h('button', { class: 'btn', onclick: () => { Object.assign(filter, { q: '', level: '', subject: '' }); app.render(); } }, t('clearFilters')))
        : h('ul', { class: 'lesson-list' }, found.map((l) => h('li', null,
          h('div', { class: 'margin' }, t('posShort', l), h('small', null, l.level)),
          h('div', { class: 'sheet-body' }, subjectTag(l.subject),
            h('h2', { dir: 'auto' }, h('a', { href: '#/lecon/' + l.id }, lessonTitle(l))),
            l.objective && h('p', { dir: 'auto' }, l.objective)),
          h('div', { class: 'sheet-actions' },
            h('button', { class: 'btn small', onclick: async () => { await app.saveLesson(M.duplicate(l, t('copySuffix'))); draw(); } }, t('duplicate')),
            h('button', { class: 'btn small', onclick: () => app.exportLesson(l) }, t('exportOne')),
            h('button', { class: 'btn small danger-text', onclick: async () => {
              if (await EM.ui.confirm(t('confirmRemove', { title: lessonTitle(l) }), t('remove')) && await app.deleteLesson(l.id)) { draw(); toast(t('removed')); }
            } }, t('remove')))))));
    };

    main.append(
      h('div', { class: 'page-head' }, h('h1', null, t('navLessons')),
        h('div', { class: 'row' },
          h('button', { class: 'btn', title: t('importHint'), onclick: async () => {
            const added = [];
            for (const f of await EM.ui.pickFile('.json,.pptx', true)) added.push(...await app.importFile(f, Object.assign({ level: st.settings.profile.level }, here())));
            if (added.length === 1) app.go('#/lecon/' + added[0].id);
            else if (added.length) draw();
          } }, t('importFile')),
          h('button', { class: 'btn primary', onclick: async () => {
            const l = app.newLessonAt(here());
            if (await app.saveLesson(l)) app.go('#/lecon/' + l.id);
          } }, icon('plus'), t('newLesson')))),
      h('div', { class: 'filters' },
        h('input', { type: 'search', value: filter.q, placeholder: t('search'), 'aria-label': t('search'), oninput: (e) => { filter.q = e.target.value; draw(); } }),
        select(filter.level, [['', t('level') + ' : ' + t('all')], ...levelOptions()], (v) => { filter.level = v; draw(); }, { 'aria-label': t('level') }),
        select(filter.subject, [['', t('subject') + ' : ' + t('allF')], ...subjectOptions()], (v) => { filter.subject = v; draw(); }, { 'aria-label': t('subject') })),
      list);
    draw();
  };

  /* ---------- Éditeur ---------- */
  EM.views.editor = function (main, id) {
    const app = EM.app;
    const l = app.lesson(id);
    if (!l) { app.go('#/lecons'); return; }
    let current = l.slides[0] ? l.slides[0].id : null;
    let timer = 0;
    const status = h('span', { class: 'status', role: 'status' }, t('saved'));

    const flush = async () => {
      if (!timer) return;
      clearTimeout(timer);
      timer = 0;
      if (await app.saveLesson(l)) status.textContent = t('saved');
    };
    const touch = () => {
      status.textContent = t('saving');
      clearTimeout(timer);
      timer = setTimeout(flush, 400);
    };
    const onHide = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', onHide);
    app.onLeave(() => { document.removeEventListener('visibilitychange', onHide); flush(); });

    const text = (obj, key, props, after) => h(props && props.rows ? 'textarea' : 'input', Object.assign({
      value: obj[key], dir: 'auto', oninput: (e) => { obj[key] = e.target.value; touch(); if (after) after(); }
    }, props));
    const number = (obj, key, min, max, after) => h('input', {
      type: 'number', min, max, value: obj[key], inputmode: 'numeric',
      oninput: (e) => { if (e.target.value === '') return; obj[key] = Math.min(max, Math.max(min, Math.round(Number(e.target.value)) || min)); touch(); if (after) after(); },
      onblur: (e) => { e.target.value = obj[key]; }
    });

    const rail = h('div', { class: 'rail' });
    const form = h('div', { class: 'slide-form' });
    const preview = h('div', { class: 'stage' });
    const total = h('span', { class: 'total' });
    const cur = () => l.slides.find((s) => s.id === current);
    const imageOf = (s) => app.media(s.image);

    let previewSeq = 0;
    async function drawPreview() {
      const s = cur();
      const seq = ++previewSeq;
      if (!s) { preview.replaceChildren(); return; }
      const image = await imageOf(s);
      if (seq === previewSeq) EM.slide.mount(preview, { slide: s, lang: l.lang, image, reveal: true });
    }
    function drawRail() {
      total.textContent = t('totalTime', { n: M.totalMinutes(l) });
      let n = 0;
      rail.replaceChildren(...M.phaseMinutes(l).map((p) => {
        const slides = l.slides.filter((s) => s.phase === p.id);
        return h('section', { class: 'phase' },
          h('header', null, h('h3', null, t('phase_' + p.id)), h('small', null, p.minutes + ' ' + t('minutes')),
            h('button', { class: 'btn icon-only small quiet', 'aria-label': t('addSlideTo', { phase: t('phase_' + p.id) }), title: t('addSlideTo', { phase: t('phase_' + p.id) }), onclick: () => add(p.id) }, icon('plus'))),
          slides.map((s) => {
            n++;
            return h('button', { class: 'thumb' + (s.id === current ? ' on' : ''), 'aria-current': s.id === current ? 'true' : null, onclick: () => pick(s.id) },
              h('b', null, n), h('span', { dir: l.lang === 'ar' ? 'rtl' : 'ltr' }, EM.slide.inline(s.title || s.body.split('\n')[0] || t('noSlideTitle'))), s.check && h('i', { title: t('slideCheck') }, icon('check')));
          }));
      }));
    }
    function pick(sid) { current = sid; drawRail(); drawForm(); drawPreview(); }
    function changed() { l.slides = M.sortSlides(l.slides); touch(); drawRail(); }
    function add(phase, over) {
      const s = M.newSlide(phase, over);
      l.slides.push(s);
      changed();
      pick(s.id);
      const f = form.querySelector('input');
      if (f) f.focus();
      return s;
    }
    function move(dir) {
      // On échange avec la voisine de la même phase ; changer de phase se fait par la liste.
      const s = cur();
      const same = l.slides.filter((x) => x.phase === s.phase);
      const other = same[same.indexOf(s) + dir];
      if (!other) return;
      const a = l.slides.indexOf(s), b = l.slides.indexOf(other);
      [l.slides[a], l.slides[b]] = [other, s];
      changed();
      drawForm();
    }
    async function images(multiple) {
      const files = await EM.ui.pickFile('image/*', multiple);
      let first = cur();
      for (const f of files) {
        let mid = null;
        try { mid = await app.addMedia(await EM.ui.shrinkImage(f)); } catch (e) { toast(t('errImage')); }
        if (!mid) continue;
        if (first) { first.image = mid; if (multiple) first = null; } else l.slides.push(M.newSlide(cur() ? cur().phase : 'open', { image: mid }));
        if (!multiple) break;
      }
      if (files.length) { changed(); drawForm(); drawPreview(); }
    }

    function drawForm() {
      const s = cur();
      if (!s) { form.replaceChildren(h('p', { class: 'hint' }, t('noSlides'))); return; }
      const same = l.slides.filter((x) => x.phase === s.phase);
      const live = () => { drawPreview(); drawRail(); };
      form.replaceChildren(
        h('div', { class: 'form-head' }, h('h3', null, t('slideN', { n: l.slides.indexOf(s) + 1 })),
          h('div', { class: 'row tight' },
            h('button', { class: 'btn small', disabled: same[0] === s, onclick: () => move(-1) }, icon('up'), t('moveUp')),
            h('button', { class: 'btn small', disabled: same[same.length - 1] === s, onclick: () => move(1) }, icon('down'), t('moveDown')),
            h('button', { class: 'btn small danger-text', onclick: () => {
              const i = l.slides.indexOf(s);
              l.slides.splice(i, 1);
              changed();
              pick((l.slides[i] || l.slides[i - 1] || {}).id || null);
              toast(t('slideRemoved'), { label: t('cancel'), run: () => { l.slides.splice(i, 0, s); changed(); pick(s.id); } });
            } }, t('remove')))),
        h('div', { class: 'grid2' },
          field(t('slidePhase'), select(s.phase, M.PHASE_IDS.map((p) => [p, t('phase_' + p)]), (v) => { s.phase = v; changed(); drawForm(); drawPreview(); })),
          field(t('slideMinutes'), number(s, 'minutes', 0, 240, drawRail))),
        field(t('slideTitle'), text(s, 'title', { dir: l.lang === 'ar' ? 'rtl' : 'ltr' }, live)),
        field(t('slideBody'), text(s, 'body', { rows: 5, dir: l.lang === 'ar' ? 'rtl' : 'ltr' }, live), t('slideBodyHint')),
        field(t('slideAnswer'), text(s, 'answer', { rows: 2, dir: l.lang === 'ar' ? 'rtl' : 'ltr' }, live), t('slideAnswerHint')),
        h('div', { class: 'field' }, h('span', { class: 'label' }, t('slideImage')),
          h('div', { class: 'row tight' },
            h('button', { class: 'btn small', onclick: () => images(false) }, s.image ? t('replaceImage') : t('chooseImage')),
            s.image && h('button', { class: 'btn small', onclick: () => { s.image = null; touch(); drawForm(); drawPreview(); } }, t('removeImage')),
            !s.image && h('button', { class: 'btn small quiet', onclick: () => images(true) }, t('manyImages')))),
        h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: s.check, onchange: (e) => { s.check = e.target.checked; touch(); drawRail(); } }),
          h('span', null, t('slideCheck'), h('small', null, t('slideCheckHint')))),
        field(t('slideNotes'), text(s, 'notes', { rows: 3 }), t('slideNotesHint')));
    }

    const cal = app.state.settings.calendar;
    const where = h('small', { class: 'hint' });
    const drawWhere = () => {
      const hit = app.state.schedule.byPos.get(C.posKey(l));
      where.textContent = hit ? formatDate(hit.date) + (hit.lost ? ' (' + t('holidayLost') + ')' : '') : t('outside');
    };
    const num = (key, n, label) => field(label, select(l[key], range(n).map((x) => [x, x]), (v) => { l[key] = Number(v); touch(); drawWhere(); }));

    main.append(
      h('div', { class: 'page-head' },
        h('div', null, h('a', { class: 'back', href: '#/lecons' }, icon('back'), t('navLessons')), h('h1', null, t('lessonSheet'))),
        h('div', { class: 'row' }, status,
          h('button', { class: 'btn', onclick: () => app.exportLesson(l) }, t('exportOne')),
          h('button', { class: 'btn primary', disabled: !l.slides.length, onclick: async () => {
            await flush();
            const hit = app.state.schedule.byPos.get(C.posKey(l));
            const today = C.today();
            // Répéter la leçon un autre jour que prévu : elle est consignée au jour réel.
            app.go('#/classe/' + l.id + '/' + (hit && hit.date === app.state.date ? app.state.date : today));
          } }, icon('play'), t('teach')))),
      h('div', { class: 'lesson-meta' },
        field(t('title'), text(l, 'title')),
        h('div', { class: 'grid-meta' },
          field(t('level'), select(l.level, levelOptions(), (v) => { l.level = v; touch(); })),
          field(t('subject'), select(l.subject, subjectOptions(), (v) => { l.subject = v; touch(); })),
          field(t('lessonLang'), select(l.lang, [['fr', t('french')], ['ar', t('arabic')]], (v) => { l.lang = v; touch(); drawForm(); drawPreview(); })),
          num('period', cal.periods.length, t('period')), num('week', 12, t('week')), num('day', 6, t('day')),
          field(t('threshold'), number(l, 'threshold', 1, 100))),
        where,
        h('div', { class: 'grid2' },
          field(t('objective'), text(l, 'objective', { rows: 2, placeholder: t('objectiveHint') })),
          field(t('materials'), text(l, 'materials', { rows: 2 })))),
      h('div', { class: 'editor' },
        h('div', { class: 'rail-wrap' }, h('div', { class: 'rail-head' }, h('h2', null, t('slides')), total), rail),
        form,
        h('div', { class: 'preview-wrap' }, h('h3', null, t('preview')), preview)));
    drawWhere();
    drawRail();
    drawForm();
    drawPreview();
  };
})(self);
