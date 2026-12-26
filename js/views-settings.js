/* Réglages : classe, application, calendrier, sauvegarde. */
(function (root) {
  'use strict';
  const EM = root.EM;
  const { h, icon, toast, field, select, range } = EM.ui;
  const { t, formatDate } = EM.i18n;
  const M = EM.model;
  const C = EM.calendar;
  EM.views = EM.views || {};

  EM.views.settings = function (main) {
    const app = EM.app;
    const s = app.state.settings;
    const p = s.profile;
    const save = () => app.saveSettings();
    const text = (key) => h('input', { value: p[key], dir: 'auto', onchange: (e) => { p[key] = e.target.value.trim(); save(); } });

    // Le calendrier s'édite sur une copie : une date incomplète ne casse jamais celui qui sert.
    const draft = JSON.parse(JSON.stringify(s.calendar));
    const box = h('div');
    const commit = () => {
      const errs = C.validate(draft);
      box.querySelectorAll('.bad').forEach((el) => el.classList.remove('bad'));
      if (errs.length) {
        for (const e of errs) {
          const el = box.querySelector('[data-row="' + (e.code.startsWith('period') ? 'period' : e.code) + e.n + '"]');
          if (el) el.classList.add('bad');
        }
        toast(t('calBad'));
        return;
      }
      s.calendar = JSON.parse(JSON.stringify(draft));
      save();
    };
    const dateInput = (obj, key, label) => h('input', { type: 'date', value: obj[key], 'aria-label': label, onchange: (e) => { obj[key] = e.target.value; commit(); } });
    const rowDel = (list, x) => h('button', { class: 'btn icon-only small quiet', 'aria-label': t('remove'), title: t('remove'), onclick: () => { list.splice(list.indexOf(x), 1); commit(); draw(); } }, icon('trash'));

    function draw() {
      const cur = app.position(C.today());
      const at = cur.pos || (cur.next && cur.next.pos) || { period: 1, week: 1, day: 1 };
      const re = { date: cur.pos ? cur.date : cur.next ? cur.next.date : C.today(), week: at.week, day: at.day };
      box.replaceChildren(
        h('p', { class: 'hint' }, t('calendarNote')),
        h('div', { class: 'cal-grid' },
          h('div', null, h('h3', null, t('period')), draft.periods.map((x) => h('div', { class: 'cal-row', 'data-row': 'period' + x.n },
            h('b', null, x.n), dateInput(x, 'start', t('periodStart')),
            h('input', { type: 'number', min: 1, max: 12, value: x.weeks, class: 'short', 'aria-label': t('weeks'), onchange: (e) => { x.weeks = Math.round(Number(e.target.value)); commit(); } }), h('small', null, t('weeks').toLowerCase())))),
          h('div', null, h('h3', null, t('vacations')), draft.vacations.map((x, i) => h('div', { class: 'cal-row', 'data-row': 'vacation' + (i + 1) },
            dateInput(x, 'from', t('from')), h('small', null, t('to')), dateInput(x, 'to', t('to')), rowDel(draft.vacations, x))),
            h('button', { class: 'btn small quiet', onclick: () => { const d = C.today(); draft.vacations.push({ from: d, to: d }); draw(); } }, icon('plus'), t('addRow'))),
          h('div', null, h('h3', null, t('holidays')), draft.holidays.map((x, i) => h('div', { class: 'cal-row', 'data-row': 'holiday' + (i + 1) },
            dateInput(x, 'date', t('date')),
            h('input', { value: x[s.lang] || '', 'aria-label': t('name'), dir: 'auto', onchange: (e) => { x[s.lang] = e.target.value; commit(); } }),
            rowDel(draft.holidays, x),
            x.estimated && h('button', { class: 'chip', title: t('saveCheck'), onclick: () => { x.estimated = false; commit(); draw(); } }, t('estimated')))),
            h('button', { class: 'btn small quiet', onclick: () => { draft.holidays.push({ date: C.today(), fr: '', ar: '' }); draw(); } }, icon('plus'), t('addRow')))),
        h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: draft.shiftOnHoliday, onchange: (e) => { draft.shiftOnHoliday = e.target.checked; commit(); } }),
          h('span', null, t('shiftOnHoliday'), h('small', null, t('shiftHint')))),
        h('div', { class: 'recal' }, h('h3', null, t('recal')), h('p', { class: 'hint' }, t('recalHint')),
          h('div', { class: 'row tight' },
            h('input', { type: 'date', value: re.date, 'aria-label': t('date'), onchange: (e) => { re.date = e.target.value; } }),
            select(re.week, range(12).map((n) => [n, t('week') + ' ' + n]), (v) => { re.week = Number(v); }, { 'aria-label': t('week') }),
            select(re.day, range(6).map((n) => [n, t('day') + ' ' + n]), (v) => { re.day = Number(v); }, { 'aria-label': t('day') }),
            h('button', { class: 'btn', onclick: () => {
              const per = draft.periods.filter((x) => x.start <= re.date).pop();
              if (!C.isYmd(re.date) || !per || C.closure(draft, re.date) || re.week > per.weeks) { toast(t('recalBad')); return; }
              draft.anchors = draft.anchors.filter((a) => a.date !== re.date).concat({ date: re.date, period: per.n, week: re.week, day: re.day });
              commit();
              draw();
              toast(t('recalDone', { date: formatDate(re.date) }));
            } }, t('recalGo'))),
          draft.anchors.length ? h('ul', { class: 'anchors' }, draft.anchors.map((a) => h('li', null, formatDate(a.date), ' : ', t('posShort', a), ' ', rowDel(draft.anchors, a)))) : h('p', { class: 'hint' }, t('recalNone'))),
        h('button', { class: 'btn small', onclick: () => {
          Object.assign(draft, JSON.parse(JSON.stringify(C.DEFAULT_CALENDAR)));
          commit();
          draw();
          toast(t('calendarReset'));
        } }, t('resetCalendar')));
    }

    main.append(
      h('div', { class: 'page-head' }, h('h1', null, t('navSettings'))),
      h('section', { class: 'panel' }, h('h2', null, t('settingsProfile')),
        h('div', { class: 'grid-meta' },
          field(t('name'), text('name')), field(t('school'), text('school')), field(t('className'), text('className')),
          field(t('level'), select(p.level, M.LEVELS.map((l) => [l, l]), (v) => { p.level = v; save(); })),
          field(t('classSize'), h('input', { type: 'number', min: 1, max: 80, value: p.classSize, onchange: (e) => {
            p.classSize = Math.max(1, Math.min(80, Math.round(Number(e.target.value)) || 30)); e.target.value = p.classSize; save();
          } })))),
      h('section', { class: 'panel' }, h('h2', null, t('settingsApp')),
        h('div', { class: 'grid-meta' },
          field(t('uiLang'), select(s.lang, [['fr', 'Français'], ['ar', 'العربية']], (v) => { s.lang = v; save(); app.applyPrefs(); app.render(); })),
          field(t('theme'), select(s.theme, [['auto', t('themeAuto')], ['light', t('themeLight')], ['dark', t('themeDark')]], (v) => { s.theme = v; save(); app.applyPrefs(); })))),
      h('section', { class: 'panel' }, h('h2', null, t('settingsData')), h('p', { class: 'hint' }, t('dataNote')),
        h('div', { class: 'row' },
          h('button', { class: 'btn', onclick: () => app.exportAll() }, t('backup')),
          h('button', { class: 'btn', onclick: async () => { const [f] = await EM.ui.pickFile('.json'); if (f) app.restore(f); } }, t('restore')))),
      h('section', { class: 'panel' }, h('h2', null, t('settingsCalendar', { year: s.calendar.year })), box));
    draw();
  };
})(self);
