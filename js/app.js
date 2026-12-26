/* État, navigation et écritures. Les écrans sont dans views-*.js. */
(function (root) {
  'use strict';
  const EM = root.EM;
  const { h, icon, toast } = EM.ui;
  const { t } = EM.i18n;
  const C = EM.calendar;

  const state = { settings: EM.model.defaultSettings(), lessons: [], logs: [], schedule: null, date: C.today(), storageOk: true };
  const mediaCache = new Map();
  let leaveGuard = null; // l'écran courant peut demander confirmation avant de partir
  let cleanup = null;
  let shownHash = '';

  const app = {
    state,
    lesson: (id) => state.lessons.find((l) => l.id === id),
    position: (date) => C.resolve(state.settings.calendar, date, state.schedule),

    async save(ops) {
      try {
        await EM.store.write(ops);
        return true;
      } catch (e) {
        console.error(e);
        toast(t('errSave'));
        return false;
      }
    },
    saveLesson(l) {
      l.updatedAt = Date.now();
      const i = state.lessons.findIndex((x) => x.id === l.id);
      if (i < 0) state.lessons.push(l);
      else state.lessons[i] = l;
      return app.save([{ store: 'lessons', put: [l.id, l] }]);
    },
    async deleteLesson(id) {
      if (!(await app.save([{ store: 'lessons', del: id }]))) return false;
      state.lessons = state.lessons.filter((l) => l.id !== id);
      app.sweepMedia();
      return true;
    },
    saveLog(log) {
      const i = state.logs.findIndex((x) => x.id === log.id);
      if (i < 0) state.logs.push(log);
      else state.logs[i] = log;
      return app.save([{ store: 'logs', put: [log.id, log] }]);
    },
    saveSettings() {
      state.schedule = C.buildSchedule(state.settings.calendar);
      return app.save([{ store: 'kv', put: ['settings', state.settings] }]);
    },

    async media(id) {
      if (!id) return null;
      if (!mediaCache.has(id)) mediaCache.set(id, (await EM.store.get('media', id)) || null);
      return mediaCache.get(id);
    },
    async addMedia(dataUrl) {
      const id = EM.model.uid();
      if (!(await app.save([{ store: 'media', put: [id, dataUrl] }]))) return null;
      mediaCache.set(id, dataUrl);
      return id;
    },
    /* Efface les images qu'aucune leçon n'utilise plus. */
    async sweepMedia() {
      const used = new Set(state.lessons.flatMap((l) => l.slides.map((s) => s.image)).filter(Boolean));
      const dead = (await EM.store.keys('media')).filter((k) => !used.has(k));
      if (dead.length) await app.save(dead.map((k) => ({ store: 'media', del: k })));
      dead.forEach((k) => mediaCache.delete(k));
    },
    async mediaOf(lessons) {
      const out = {};
      for (const id of new Set(lessons.flatMap((l) => l.slides.map((s) => s.image)).filter(Boolean))) {
        const v = await app.media(id);
        if (v) out[id] = v;
      }
      return out;
    },

    async exportLesson(l) {
      EM.ui.download(EM.ui.fileName(l.title) + '.json', EM.model.pack({ lessons: [l], media: await app.mediaOf([l]) }));
    },
    async exportAll() {
      EM.ui.download('edu-mama-' + C.today() + '.json', EM.model.pack({
        lessons: state.lessons, logs: state.logs, settings: state.settings, media: await app.mediaOf(state.lessons)
      }));
    },
    /* Ajoute les leçons d'un fichier sans jamais écraser les vôtres. Renvoie les leçons ajoutées. */
    async importFile(file, defaults) {
      if (/\.pptx$/i.test(file.name)) return app.importPptx(file, defaults);
      const r = EM.model.unpack(await file.text());
      if (r.error) { toast(t('err' + r.error[0].toUpperCase() + r.error.slice(1))); return []; }
      const ops = [];
      const added = r.lessons.map((l) => {
        const own = app.lesson(l.id) ? EM.model.duplicate(l, t('copySuffix')) : l;
        // Nouvel identifiant d'image : deux fichiers ne peuvent pas se marcher dessus.
        own.slides.forEach((s) => {
          if (!s.image) return;
          const data = r.media[s.image];
          s.image = data ? EM.model.uid() : null;
          if (data) ops.push({ store: 'media', put: [s.image, data] });
        });
        ops.push({ store: 'lessons', put: [own.id, own] });
        return own;
      });
      if (!added.length || !(await app.save(ops))) return [];
      state.lessons.push(...added);
      toast(t('importedLessons', { n: added.length }));
      return added;
    },
    async importPptx(file, defaults) {
      let pages;
      try {
        pages = await EM.pptx.parse(await file.arrayBuffer());
        if (!pages.length) throw new Error('empty');
      } catch (e) {
        console.error(e);
        toast(t('errPptx'));
        return [];
      }
      const slides = [];
      for (const p of pages) {
        let image = null;
        if (p.image) {
          try { image = await app.addMedia(await EM.ui.shrinkImage(p.image)); } catch (e) { console.warn('image ignorée', e); }
        }
        slides.push(EM.model.newSlide('open', { title: p.title, body: p.body, notes: p.notes, image }));
      }
      const arabic = /[\u0600-\u06FF]/.test(slides.map((s) => s.title + s.body).join(''));
      const l = EM.model.newLesson(Object.assign({}, defaults, {
        title: file.name.replace(/\.pptx$/i, ''), lang: arabic ? 'ar' : 'fr', slides
      }));
      if (!(await app.saveLesson(l))) return [];
      toast(t('importedPptx', { n: slides.length }));
      return [l];
    },
    async restore(file) {
      const r = EM.model.unpack(await file.text());
      if (r.error) { toast(t('err' + r.error[0].toUpperCase() + r.error.slice(1))); return; }
      if (!(await EM.ui.confirm(t('restoreConfirm', { n: r.lessons.length }), t('restoreGo')))) return;
      const settings = r.settings ? EM.model.cleanSettings(r.settings) : state.settings;
      const ok = await app.save([
        { store: 'lessons', clear: true }, { store: 'logs', clear: true }, { store: 'media', clear: true },
        ...r.lessons.map((l) => ({ store: 'lessons', put: [l.id, l] })),
        ...r.logs.map((l) => ({ store: 'logs', put: [l.id, l] })),
        ...Object.entries(r.media).map(([k, v]) => ({ store: 'media', put: [k, v] })),
        { store: 'kv', put: ['settings', settings] }
      ]);
      if (!ok) return;
      mediaCache.clear();
      Object.assign(state, { lessons: r.lessons, logs: r.logs, settings, schedule: C.buildSchedule(settings.calendar) });
      app.applyPrefs();
      app.render();
      toast(t('restored'));
    },

    newLessonAt(pos) {
      const lang = state.settings.lang;
      return EM.model.newLesson({ level: state.settings.profile.level, lang, subject: lang === 'ar' ? 'ar' : 'fr', period: pos.period, week: pos.week, day: pos.day });
    },

    applyPrefs() {
      EM.i18n.setLang(state.settings.lang);
      const el = document.documentElement;
      el.lang = state.settings.lang;
      el.dir = EM.i18n.dir();
      if (state.settings.theme === 'auto') delete el.dataset.theme;
      else el.dataset.theme = state.settings.theme;
    },
    go(hash) { location.hash = hash; },
    guard(fn) { leaveGuard = fn; },
    onLeave(fn) { cleanup = fn; },
    render
  };
  EM.app = app;

  const NAV = [['#/', 'navToday'], ['#/lecons', 'navLessons'], ['#/journal', 'navJournal'], ['#/reglages', 'navSettings']];

  function render() {
    if (cleanup) { const c = cleanup; cleanup = null; c(); }
    leaveGuard = null;
    shownHash = location.hash;
    const [name, ...args] = (location.hash.replace(/^#\/?/, '') || 'jour').split('/').map(decodeURIComponent);
    const V = EM.views;
    const view = { jour: V.today, lecons: V.lessons, lecon: V.editor, classe: V.cockpit, journal: V.journal, reglages: V.settings }[name] || V.today;
    const full = view === V.cockpit;
    const active = { lecons: 1, lecon: 1, journal: 2, reglages: 3 }[name] || 0;
    const main = h('main', { id: 'main', class: 'view-' + name, tabindex: '-1' });
    document.getElementById('app').replaceChildren(
      full ? '' : h('header', { class: 'top' },
        h('a', { class: 'brand', href: '#/' }, 'Edu-Mama'),
        h('nav', null, NAV.map(([href, key], i) => h('a', { href, 'aria-current': i === active ? 'page' : null }, t(key))))),
      !state.storageOk && !full ? h('p', { class: 'banner', role: 'alert' }, t('noStorage')) : '',
      main);
    document.title = 'Edu-Mama';
    view(main, ...args);
  }

  async function onHash() {
    if (location.hash === shownHash) return;
    if (leaveGuard) {
      const target = location.hash;
      const fn = leaveGuard;
      history.replaceState(null, '', shownHash || '#/');
      if (!(await fn())) return;
      leaveGuard = null;
      history.replaceState(null, '', target);
    }
    render();
    scrollTo(0, 0);
    document.getElementById('main').focus({ preventScroll: true });
  }

  async function start() {
    if (location.hash === '#/projeter') { EM.projector.start(); return; }
    state.storageOk = await EM.store.open();
    try {
      state.settings = EM.model.cleanSettings(await EM.store.get('kv', 'settings'));
      state.lessons = await EM.store.all('lessons');
      state.logs = await EM.store.all('logs');
    } catch (e) { console.error(e); state.storageOk = false; }
    state.schedule = C.buildSchedule(state.settings.calendar);
    app.applyPrefs();
    render();
    app.sweepMedia().catch(console.warn);
    root.addEventListener('hashchange', onHash);
    root.addEventListener('beforeunload', (e) => { if (leaveGuard) e.preventDefault(); });
    // Demande au navigateur de ne pas vider les leçons quand l'espace manque.
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && document.querySelector('link[rel=manifest]')) registerWorker();
  }

  async function registerWorker() {
    try {
      const reg = await navigator.serviceWorker.register('sw.js');
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w.addEventListener('statechange', () => {
          if (w.state !== 'installed') return;
          // Jamais de rechargement automatique : on ne coupe pas une séance en cours.
          if (navigator.serviceWorker.controller) toast(t('updateReady'), { label: t('reload'), run: () => location.reload() });
          else toast(t('offlineReady'));
        });
      });
    } catch (e) { console.warn('service worker', e); }
  }
  document.addEventListener('DOMContentLoaded', start);
})(self);
