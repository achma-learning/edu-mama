/* Calendrier scolaire : une date <-> une position (période, semaine, jour).
 *
 * Un seul générateur (buildSchedule) produit toutes les correspondances. L'écran
 * « Aujourd'hui », le cahier journal et l'éditeur lisent le même résultat : ils ne
 * peuvent donc pas se contredire autour d'un jour férié.
 */
(function (root) {
  'use strict';
  const EM = (root.EM = root.EM || {});

  const DAYS_PER_WEEK = 6; // lundi -> samedi

  /* Vacances : recoupées avec la presse marocaine (note ministérielle 047.26).
   * Fêtes religieuses : estimations astronomiques, à confirmer par l'enseignant. */
  const DEFAULT_CALENDAR = {
    year: '2026-2027',
    periods: [
      { n: 1, start: '2026-09-07', weeks: 6 },
      { n: 2, start: '2026-10-26', weeks: 6 },
      { n: 3, start: '2026-12-14', weeks: 6 },
      { n: 4, start: '2027-02-01', weeks: 7 },
      { n: 5, start: '2027-03-29', weeks: 6 },
      { n: 6, start: '2027-05-17', weeks: 6 }
    ],
    vacations: [
      { from: '2026-10-18', to: '2026-10-25' },
      { from: '2026-12-06', to: '2026-12-13' },
      { from: '2027-01-24', to: '2027-01-31' },
      { from: '2027-03-21', to: '2027-03-28' },
      { from: '2027-05-09', to: '2027-05-16' }
    ],
    holidays: [
      { date: '2026-10-31', fr: "Fête de l'Unité", ar: 'عيد الوحدة' },
      { date: '2026-11-06', fr: 'Marche Verte', ar: 'ذكرى المسيرة الخضراء' },
      { date: '2026-11-18', fr: "Fête de l'Indépendance", ar: 'عيد الاستقلال' },
      { date: '2027-01-01', fr: 'Nouvel An', ar: 'رأس السنة الميلادية' },
      { date: '2027-01-11', fr: "Manifeste de l'Indépendance", ar: 'ذكرى تقديم وثيقة الاستقلال' },
      { date: '2027-01-14', fr: 'Nouvel An amazigh', ar: 'رأس السنة الأمازيغية' },
      { date: '2027-03-10', fr: 'Aïd al-Fitr', ar: 'عيد الفطر', estimated: true },
      { date: '2027-03-11', fr: 'Aïd al-Fitr', ar: 'عيد الفطر', estimated: true },
      { date: '2027-05-01', fr: 'Fête du Travail', ar: 'عيد الشغل' },
      { date: '2027-05-17', fr: 'Aïd al-Adha', ar: 'عيد الأضحى', estimated: true },
      { date: '2027-05-18', fr: 'Aïd al-Adha', ar: 'عيد الأضحى', estimated: true }
    ],
    // false : un jour férié fait sauter la séance, la semaine reste calée sur le lundi.
    // true  : la séance est reportée au jour de classe suivant.
    shiftOnHoliday: false,
    // Recalages : « à cette date, ma classe en est à P/S/J ».
    anchors: []
  };

  const RE = /^\d{4}-\d{2}-\d{2}$/;

  function isYmd(s) {
    if (!RE.test(s || '')) return false;
    const d = new Date(s + 'T00:00:00Z');
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }
  // Calculs en UTC : aucune surprise de changement d'heure (le Maroc en change au Ramadan).
  function addDays(s, n) {
    const d = new Date(s + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function weekday(s) {
    return new Date(s + 'T00:00:00Z').getUTCDay(); // 0 = dimanche
  }
  function today(now) {
    const d = now || new Date();
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function closure(cal, ymd) {
    const vac = cal.vacations.find((v) => ymd >= v.from && ymd <= v.to);
    if (vac) return { type: 'vacation', until: vac.to };
    if (weekday(ymd) === 0) return { type: 'sunday' };
    const hol = cal.holidays.find((h) => h.date === ymd);
    if (hol) return { type: 'holiday', holiday: hol };
    return null;
  }

  function buildSchedule(cal) {
    const byDate = new Map();
    const byPos = new Map();
    const periods = cal.periods.slice().sort((a, b) => (a.start < b.start ? -1 : 1));
    periods.forEach((p, i) => {
      if (!isYmd(p.start)) return;
      const limit = periods[i + 1] ? periods[i + 1].start : addDays(p.start, 120);
      const anchors = new Map(
        (cal.anchors || []).filter((a) => a.period === p.n).map((a) => [a.date, a])
      );
      let step = 0; // nombre de séances depuis S1-J1
      for (let d = p.start; d < limit; d = addDays(d, 1)) {
        const c = closure(cal, d);
        const a = anchors.get(d);
        if (a) step = (a.week - 1) * DAYS_PER_WEEK + (a.day - 1);
        if (c && c.type !== 'holiday') continue;
        if (c && cal.shiftOnHoliday) continue;
        const week = Math.floor(step / DAYS_PER_WEEK) + 1;
        if (week > p.weeks) break;
        const pos = { period: p.n, week, day: (step % DAYS_PER_WEEK) + 1 };
        const key = posKey(pos);
        if (!c) byDate.set(d, pos);
        // Une séance tombée un jour férié garde sa date théorique, marquée comme perdue.
        if (!byPos.has(key) || byPos.get(key).lost) byPos.set(key, { date: d, lost: Boolean(c) });
        step++;
      }
    });
    return { byDate, byPos };
  }

  function posKey(p) {
    return p.period + '-' + p.week + '-' + p.day;
  }

  /* Que se passe-t-il à cette date ? */
  function resolve(cal, ymd, schedule) {
    const s = schedule || buildSchedule(cal);
    const pos = s.byDate.get(ymd);
    if (pos) return { type: 'class', date: ymd, pos };
    const c = closure(cal, ymd) || { type: 'outside' };
    const next = nextClass(cal, ymd, 1, s);
    return Object.assign({ date: ymd, next }, c);
  }

  /* Prochain (dir = 1) ou précédent (dir = -1) jour de classe, ou null. */
  function nextClass(cal, ymd, dir, schedule) {
    const s = schedule || buildSchedule(cal);
    let best = null;
    for (const d of s.byDate.keys()) {
      if (dir > 0 ? d > ymd && (!best || d < best) : d < ymd && (!best || d > best)) best = d;
    }
    return best ? { date: best, pos: s.byDate.get(best) } : null;
  }

  function weekDates(cal, period, week, schedule) {
    const s = schedule || buildSchedule(cal);
    const out = [];
    for (let day = 1; day <= DAYS_PER_WEEK; day++) {
      const hit = s.byPos.get(posKey({ period, week, day }));
      out.push({ day, date: hit ? hit.date : null, lost: hit ? hit.lost : false });
    }
    return out;
  }

  /* Liste de problèmes lisibles ; vide = calendrier utilisable. */
  function validate(cal) {
    const errs = [];
    const starts = cal.periods.map((p) => p.start);
    cal.periods.forEach((p, i) => {
      if (!isYmd(p.start)) errs.push({ code: 'periodDate', n: p.n });
      else if (i && isYmd(starts[i - 1]) && p.start <= starts[i - 1]) errs.push({ code: 'periodOrder', n: p.n });
      if (!(Number.isInteger(p.weeks) && p.weeks >= 1 && p.weeks <= 12)) errs.push({ code: 'periodWeeks', n: p.n });
    });
    cal.vacations.forEach((v, i) => {
      if (!isYmd(v.from) || !isYmd(v.to) || v.to < v.from) errs.push({ code: 'vacation', n: i + 1 });
    });
    cal.holidays.forEach((h, i) => {
      if (!isYmd(h.date)) errs.push({ code: 'holiday', n: i + 1 });
    });
    return errs;
  }

  EM.calendar = {
    DAYS_PER_WEEK, DEFAULT_CALENDAR, isYmd, addDays, weekday, today, closure,
    buildSchedule, posKey, resolve, nextClass, weekDates, validate
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = EM.calendar;
})(typeof self !== 'undefined' ? self : globalThis);
