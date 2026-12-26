'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/calendar.js');
const cal = (over) => Object.assign(structuredClone(C.DEFAULT_CALENDAR), over);

test('le premier jour de chaque période est S1-J1, sauf fermeture', () => {
  const c = cal({ holidays: [] });
  for (const p of c.periods) {
    assert.deepEqual(C.resolve(c, p.start).pos, { period: p.n, week: 1, day: 1 });
  }
});

test('les semaines restent calées du lundi au samedi malgré un férié', () => {
  const c = cal();
  // Mercredi 18 novembre 2026, férié : la séance J3 est perdue, jeudi est bien J4.
  assert.equal(C.resolve(c, '2026-11-18').type, 'holiday');
  assert.deepEqual(C.resolve(c, '2026-11-19').pos, { period: 2, week: 4, day: 4 });
  const wk = C.weekDates(c, 2, 4);
  assert.deepEqual(wk[2], { day: 3, date: '2026-11-18', lost: true });
});

test('avec report, la séance glisse au jour de classe suivant et aucune n\'est perdue', () => {
  const c = cal({ shiftOnHoliday: true });
  // Avant : 31/10 et 06/11 fériés, donc deux séances de décalage + celle du 18/11.
  assert.deepEqual(C.resolve(c, '2026-11-19').pos, { period: 2, week: 4, day: 1 });
  for (let w = 1; w <= 5; w++) assert.ok(C.weekDates(c, 2, w).every((d) => d.date && !d.lost));
});

test('une date ne correspond qu\'à une seule position, et réciproquement', () => {
  for (const shiftOnHoliday of [false, true]) {
    const s = C.buildSchedule(cal({ shiftOnHoliday }));
    const seen = new Set([...s.byDate.values()].map(C.posKey));
    assert.equal(seen.size, s.byDate.size);
    for (const [d, pos] of s.byDate) assert.equal(s.byPos.get(C.posKey(pos)).date, d);
  }
});

test('aucune séance un dimanche, pendant les vacances ou un jour férié', () => {
  const c = cal();
  for (const d of C.buildSchedule(c).byDate.keys()) assert.equal(C.closure(c, d), null);
});

test('dimanche et vacances indiquent la prochaine séance', () => {
  const c = cal();
  assert.equal(C.resolve(c, '2026-12-27').type, 'sunday');
  assert.deepEqual(C.resolve(c, '2026-12-27').next, { date: '2026-12-28', pos: { period: 3, week: 3, day: 1 } });
  const v = C.resolve(c, '2026-12-08');
  assert.equal(v.type, 'vacation');
  assert.equal(v.next.date, '2026-12-14');
});

test('hors année scolaire', () => {
  assert.equal(C.resolve(cal(), '2026-08-03').type, 'outside');
  assert.equal(C.resolve(cal(), '2026-08-03').next.date, '2026-09-07');
  assert.equal(C.resolve(cal(), '2027-08-02').next, null);
});

test('un recalage décale la suite de la période, pas les autres', () => {
  const c = cal({ anchors: [{ date: '2026-12-28', period: 3, week: 2, day: 1 }] });
  assert.deepEqual(C.resolve(c, '2026-12-28').pos, { period: 3, week: 2, day: 1 });
  assert.deepEqual(C.resolve(c, '2026-12-29').pos, { period: 3, week: 2, day: 2 });
  assert.deepEqual(C.resolve(c, '2027-02-01').pos, { period: 4, week: 1, day: 1 });
});

test('navigation jour précédent / suivant', () => {
  assert.equal(C.nextClass(cal(), '2026-12-28', -1).date, '2026-12-26');
  assert.equal(C.nextClass(cal(), '2026-09-07', -1), null);
});

test('validation du calendrier', () => {
  assert.deepEqual(C.validate(cal()), []);
  const bad = cal();
  bad.periods[1].start = '2026-02-31';
  bad.vacations[0].to = '2026-01-01';
  assert.deepEqual(C.validate(bad).map((e) => e.code), ['periodDate', 'vacation']);
});
