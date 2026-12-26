/* Leçon, séance réalisée, import / export. Fonctions pures, sans DOM. */
(function (root) {
  'use strict';
  const EM = (root.EM = root.EM || {});
  if (typeof module !== 'undefined' && module.exports && !EM.calendar) require('./calendar.js');

  // Démarche de l'enseignement explicite. Durées indicatives, modifiables.
  const PHASES = [
    { id: 'open', minutes: 5 },
    { id: 'model', minutes: 10 },
    { id: 'guided', minutes: 15 },
    { id: 'solo', minutes: 10 },
    { id: 'close', minutes: 5 }
  ];
  const PHASE_IDS = PHASES.map((p) => p.id);
  const SUBJECTS = ['fr', 'ar', 'math', 'sci', 'islam', 'social', 'amazigh', 'art', 'sport'];
  const LEVELS = ['1AEP', '2AEP', '3AEP', '4AEP', '5AEP', '6AEP', '1+2', '3+4', '5+6'];
  const FORMAT = 'edu-mama';
  const FORMAT_VERSION = 1;

  function uid() {
    const c = root.crypto;
    if (c && c.randomUUID) return c.randomUUID();
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
  }

  function newSlide(phase, over) {
    return Object.assign(
      { id: uid(), phase: phase || 'open', title: '', body: '', answer: '', notes: '', minutes: 0, image: null, check: false },
      over
    );
  }

  function newLesson(over) {
    const o = over || {};
    const lesson = Object.assign(
      { id: uid(), title: '', lang: 'fr', level: '4AEP', subject: 'fr', period: 1, week: 1, day: 1, objective: '', materials: '', threshold: 80 },
      o
    );
    if (!o.slides) {
      lesson.slides = PHASES.map((p) => newSlide(p.id, { minutes: p.minutes, check: p.id === 'guided' }));
    }
    lesson.updatedAt = Date.now();
    return lesson;
  }

  /* Range les diapositives dans l'ordre de la démarche, sans changer l'ordre interne d'une phase. */
  function sortSlides(slides) {
    return PHASE_IDS.flatMap((id) => slides.filter((s) => s.phase === id));
  }

  function phaseMinutes(lesson) {
    return PHASE_IDS.map((id) => ({
      id,
      minutes: lesson.slides.filter((s) => s.phase === id).reduce((t, s) => t + (s.minutes || 0), 0)
    }));
  }
  function totalMinutes(lesson) {
    return phaseMinutes(lesson).reduce((t, p) => t + p.minutes, 0);
  }

  function lessonsFor(lessons, filter) {
    const f = filter || {};
    const q = (f.q || '').trim().toLocaleLowerCase();
    const hit = (l) =>
      (!f.level || l.level === f.level) &&
      (!f.subject || l.subject === f.subject) &&
      (!f.pos || (l.period === f.pos.period && l.week === f.pos.week && l.day === f.pos.day)) &&
      (!q || (l.title + ' ' + l.objective).toLocaleLowerCase().includes(q));
    return lessons.filter(hit).sort(
      (a, b) =>
        a.period - b.period || a.week - b.week || a.day - b.day ||
        SUBJECTS.indexOf(a.subject) - SUBJECTS.indexOf(b.subject) || a.title.localeCompare(b.title)
    );
  }

  /* Vérification de la compréhension : que faire après avoir compté les réussites ?
   * Au seuil ou plus : avancer. Moins de la moitié : le modelage n'a pas suffi. Sinon : guider encore. */
  function advise(ok, total, threshold) {
    if (!total) return null;
    const pct = Math.floor((ok * 100) / total); // arrondi vers le bas : 79,6 % ne s'affiche pas « 80 % »
    const step = ok * 100 >= threshold * total ? 'advance' : ok * 2 < total ? 'model' : 'guided';
    return { pct, step };
  }

  /* Repère les calculs (« 42 - 15 = ? ») dans une ligne. Dans un texte arabe, le navigateur les
   * afficherait à l'envers (« 15 - 42 ») : on les isole pour les écrire de gauche à droite. */
  const MATH = /(?:\*\*)?[\d?؟…][\d.,]*(?:\*\*)?(?:\s*[-+−×÷*\/=<>≤≥]\s*(?:\*\*)?[\d?؟…][\d.,]*(?:\*\*)?)+/g;
  function splitMath(line) {
    const out = [];
    let at = 0;
    for (const m of line.matchAll(MATH)) {
      // La ponctuation qui termine la phrase n'appartient pas au calcul ; un ** orphelin non plus.
      let s = m[0].replace(/[.,]+$/, '');
      if ((s.match(/\*\*/g) || []).length % 2) s = s.startsWith('**') ? '' : s.replace(/\*\*$/, '');
      if (!s || (s.match(/\*\*/g) || []).length % 2) continue;
      if (m.index > at) out.push({ text: line.slice(at, m.index) });
      out.push({ math: s });
      at = m.index + s.length;
    }
    if (at < line.length) out.push({ text: line.slice(at) });
    return out;
  }

  /* Tirage sans remise : chaque élève est interrogé une fois avant qu'un numéro revienne. */
  function drawPupil(classSize, drawn, rnd) {
    const all = Array.from({ length: Math.max(0, classSize) }, (_, i) => i + 1);
    if (!all.length) return null;
    let left = all.filter((n) => !drawn.includes(n));
    let done = drawn;
    if (!left.length) {
      const last = drawn[drawn.length - 1];
      left = all.length > 1 ? all.filter((n) => n !== last) : all;
      done = [];
    }
    const n = left[Math.floor((rnd || Math.random)() * left.length)];
    return { n, drawn: done.concat(n) };
  }

  /* ---- Import ---- Un fichier reçu d'un collègue n'est pas digne de confiance : on
   * reconstruit chaque objet champ par champ au lieu de recopier ce qui arrive. */
  const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
  const int = (v, lo, hi, dflt) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : dflt;
  };
  const oneOf = (v, list, dflt) => (list.includes(v) ? v : dflt);
  const DATA_IMAGE = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;

  function cleanLesson(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.slides)) return null;
    const slides = raw.slides.filter((s) => s && typeof s === 'object').slice(0, 400).map((s) =>
      newSlide(oneOf(s.phase, PHASE_IDS, 'open'), {
        id: str(s.id, 80) || uid(),
        title: str(s.title, 300), body: str(s.body, 5000), answer: str(s.answer, 3000), notes: str(s.notes, 5000),
        minutes: int(s.minutes, 0, 240, 0),
        image: str(s.image, 80) || null,
        check: s.check === true
      })
    );
    return {
      id: str(raw.id, 80) || uid(),
      title: str(raw.title, 300),
      lang: oneOf(raw.lang, ['fr', 'ar'], 'fr'),
      level: oneOf(raw.level, LEVELS, '4AEP'),
      subject: oneOf(raw.subject, SUBJECTS, 'fr'),
      period: int(raw.period, 1, 6, 1), week: int(raw.week, 1, 12, 1), day: int(raw.day, 1, 6, 1),
      objective: str(raw.objective, 2000), materials: str(raw.materials, 2000),
      threshold: int(raw.threshold, 1, 100, 80),
      slides: sortSlides(slides),
      updatedAt: int(raw.updatedAt, 0, 8.64e15, Date.now())
    };
  }

  function cleanLog(raw) {
    if (!raw || typeof raw !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(raw.date || '')) return null;
    return {
      id: str(raw.id, 200) || uid(),
      date: raw.date, lessonId: str(raw.lessonId, 80), title: str(raw.title, 300),
      subject: oneOf(raw.subject, SUBJECTS, 'fr'), level: oneOf(raw.level, LEVELS, '4AEP'),
      minutes: int(raw.minutes, 0, 1000, 0), remark: str(raw.remark, 5000),
      checks: (Array.isArray(raw.checks) ? raw.checks : []).filter((c) => c && typeof c === 'object').slice(0, 200)
        .map((c) => ({ slideId: str(c.slideId, 80), title: str(c.title, 300), ok: int(c.ok, 0, 200, 0), total: int(c.total, 0, 200, 0) }))
    };
  }

  function defaultSettings() {
    return {
      lang: 'fr', theme: 'auto',
      profile: { name: '', school: '', className: '', level: '4AEP', classSize: 30 },
      calendar: JSON.parse(JSON.stringify(root.EM.calendar.DEFAULT_CALENDAR))
    };
  }

  function cleanSettings(raw) {
    const d = defaultSettings();
    const r = raw && typeof raw === 'object' ? raw : {};
    const p = r.profile || {};
    const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object').slice(0, 100) : []);
    const out = {
      lang: oneOf(r.lang, ['fr', 'ar'], d.lang), theme: oneOf(r.theme, ['auto', 'light', 'dark'], d.theme),
      profile: {
        name: str(p.name, 200), school: str(p.school, 200), className: str(p.className, 100),
        level: oneOf(p.level, LEVELS, d.profile.level), classSize: int(p.classSize, 1, 80, 30)
      },
      calendar: d.calendar
    };
    const c = r.calendar;
    if (c && typeof c === 'object' && list(c.periods).length) {
      const cal = {
        year: str(c.year, 20),
        periods: list(c.periods).map((x, i) => ({ n: i + 1, start: str(x.start, 10), weeks: int(x.weeks, 1, 12, 6) })),
        vacations: list(c.vacations).map((x) => ({ from: str(x.from, 10), to: str(x.to, 10) })),
        holidays: list(c.holidays).map((x) => ({ date: str(x.date, 10), fr: str(x.fr, 100), ar: str(x.ar, 100), estimated: x.estimated === true })),
        shiftOnHoliday: c.shiftOnHoliday === true,
        anchors: list(c.anchors).map((x) => ({ date: str(x.date, 10), period: int(x.period, 1, 6, 1), week: int(x.week, 1, 12, 1), day: int(x.day, 1, 6, 1) }))
      };
      if (!root.EM.calendar.validate(cal).length) out.calendar = cal;
    }
    return out;
  }

  function pack(data) {
    return JSON.stringify(Object.assign({ format: FORMAT, version: FORMAT_VERSION, exportedAt: new Date().toISOString() }, data));
  }

  function unpack(text) {
    let raw;
    try { raw = JSON.parse(text); } catch (e) { return { error: 'notJson' }; }
    if (!raw || raw.format !== FORMAT) return { error: 'notEduMama' };
    if (raw.version > FORMAT_VERSION) return { error: 'tooNew' };
    const lessons = (Array.isArray(raw.lessons) ? raw.lessons : []).map(cleanLesson).filter(Boolean);
    const logs = (Array.isArray(raw.logs) ? raw.logs : []).map(cleanLog).filter(Boolean);
    const media = {};
    for (const [k, v] of Object.entries(raw.media || {})) {
      if (k.length <= 80 && typeof v === 'string' && DATA_IMAGE.test(v)) media[k] = v;
    }
    return { lessons, logs, media, settings: raw.settings && typeof raw.settings === 'object' ? raw.settings : null };
  }

  /* Copie indépendante (nouveaux identifiants), pour « Dupliquer ». Les images sont partagées. */
  function duplicate(lesson, titleSuffix) {
    const c = JSON.parse(JSON.stringify(lesson));
    c.id = uid();
    c.title = (c.title + ' ' + (titleSuffix || '')).trim();
    c.slides.forEach((s) => { s.id = uid(); });
    c.updatedAt = Date.now();
    return c;
  }

  EM.model = {
    PHASES, PHASE_IDS, SUBJECTS, LEVELS, uid, newSlide, newLesson, sortSlides, phaseMinutes, totalMinutes,
    lessonsFor, splitMath, advise, drawPupil, cleanLesson, cleanLog, defaultSettings, cleanSettings, pack, unpack, duplicate
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = EM.model;
})(typeof self !== 'undefined' ? self : globalThis);
