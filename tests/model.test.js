'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/model.js');
const { resolvePath } = require('../js/pptx.js');

test('une leçon neuve suit les cinq phases et dure 45 minutes', () => {
  const l = M.newLesson();
  assert.deepEqual(l.slides.map((s) => s.phase), M.PHASE_IDS);
  assert.equal(M.totalMinutes(l), 45);
});

test('le tri par phase garde l\'ordre interne', () => {
  const s = [['a', 'close'], ['b', 'open'], ['c', 'close'], ['d', 'open']].map(([id, p]) => M.newSlide(p, { id }));
  assert.deepEqual(M.sortSlides(s).map((x) => x.id), ['b', 'd', 'a', 'c']);
});

test('conseil après vérification : bornes exactes', () => {
  assert.equal(M.advise(24, 30, 80).step, 'advance'); // 80 % pile
  assert.equal(M.advise(23, 30, 80).step, 'guided');
  assert.equal(M.advise(15, 30, 80).step, 'guided');  // la moitié pile
  assert.equal(M.advise(14, 30, 80).step, 'model');
  assert.equal(M.advise(0, 0, 80), null);
  // 79,6 % : le pourcentage affiché ne doit pas contredire le conseil
  assert.deepEqual(M.advise(39, 49, 80), { pct: 79, step: 'guided' });
});

test('tirage : tout le monde passe avant qu\'un numéro revienne', () => {
  let drawn = [];
  const seen = new Set();
  for (let i = 0; i < 25; i++) { const r = M.drawPupil(25, drawn); drawn = r.drawn; seen.add(r.n); }
  assert.equal(seen.size, 25);
  const last = drawn[24];
  for (let i = 0; i < 50; i++) assert.notEqual(M.drawPupil(25, drawn).n, last);
  assert.equal(M.drawPupil(0, []), null);
});

test('export puis import : rien ne se perd', () => {
  const l = M.newLesson({ title: 'الجمع بالاحتفاظ', lang: 'ar', subject: 'math' });
  l.slides[0].image = 'm1';
  const r = M.unpack(M.pack({ lessons: [l], media: { m1: 'data:image/png;base64,AAAA' } }));
  assert.deepEqual(r.lessons[0], l);
  assert.deepEqual(r.media, { m1: 'data:image/png;base64,AAAA' });
});

test('import : fichiers étrangers refusés, valeurs douteuses neutralisées', () => {
  assert.equal(M.unpack('oops').error, 'notJson');
  assert.equal(M.unpack('{"a":1}').error, 'notEduMama');
  assert.equal(M.unpack('{"format":"edu-mama","version":99}').error, 'tooNew');
  const r = M.unpack(JSON.stringify({
    format: 'edu-mama', version: 1,
    lessons: [{ title: 5, level: 'x', day: 99, slides: [{ phase: '??', minutes: -4 }, null] }, { title: 'sans diapos' }],
    media: { a: 'javascript:alert(1)', b: 'data:text/html;base64,AAAA', c: 'data:image/svg+xml;base64,AAAA' }
  }));
  assert.equal(r.lessons.length, 1);
  const l = r.lessons[0];
  assert.deepEqual([l.title, l.level, l.day, l.slides.length, l.slides[0].phase, l.slides[0].minutes], ['', '4AEP', 6, 1, 'open', 0]);
  assert.deepEqual(r.media, {});
});

test('filtre par position, niveau et texte', () => {
  const a = M.newLesson({ title: 'Le pluriel', period: 2, week: 1, day: 3 });
  const b = M.newLesson({ title: 'Les fractions', subject: 'math', period: 2, week: 1, day: 3, level: '5AEP' });
  assert.deepEqual(M.lessonsFor([a, b], { pos: { period: 2, week: 1, day: 3 }, level: '4AEP' }), [a]);
  assert.deepEqual(M.lessonsFor([a, b], { q: 'FRACT' }), [b]);
});

test('dupliquer donne une leçon indépendante', () => {
  const a = M.newLesson({ title: 'X' });
  const b = M.duplicate(a, '(copie)');
  assert.notEqual(a.id, b.id);
  b.slides[0].title = 'changé';
  assert.equal(a.slides[0].title, '');
});

test('chemins relatifs dans un pptx', () => {
  assert.equal(resolvePath('ppt/slides/slide1.xml', '../media/image1.png'), 'ppt/media/image1.png');
  assert.equal(resolvePath('ppt/slides/slide1.xml', '/ppt/media/i.png'), 'ppt/media/i.png');
});

test('réglages : valeurs inconnues ignorées, calendrier invalide remplacé', () => {
  const d = M.defaultSettings();
  assert.deepEqual(M.cleanSettings(null), d);
  assert.deepEqual(M.cleanSettings(JSON.parse(JSON.stringify(d))).profile, d.profile);
  const bad = M.defaultSettings();
  bad.theme = 'rose'; bad.profile.classSize = 9999; bad.calendar.periods[0].start = 'hier';
  const r = M.cleanSettings(bad);
  assert.equal(r.theme, 'auto');
  assert.equal(r.profile.classSize, 80);
  assert.equal(r.calendar.periods[0].start, '2026-09-07');
});

test('les calculs sont isolés du texte, avec leur mise en valeur', () => {
  const math = (l) => M.splitMath(l).filter((p) => p.math).map((p) => p.math);
  assert.deepEqual(math('42 - 15 = ؟'), ['42 - 15 = ؟']);
  assert.deepEqual(math('27 + 15 = **42**'), ['27 + 15 = **42**']);
  assert.deepEqual(math('8 + 4 = 12، ثم 1 + 3 + 2 = 6، إذن **62**'), ['8 + 4 = 12', '1 + 3 + 2 = 6']);
  assert.deepEqual(math('Donc 3 × 4 = 12.'), ['3 × 4 = 12']);
  for (const l of ['Un cahier, deux **cahiers**.', 'نكتب **10 أو أكثر**', 'الصفحة 12', 'terminé par -eau', '**7 + 5** وحدات', 'أكتب **2 + 3 وحدات**']) {
    assert.equal(M.splitMath(l).map((p) => p.math || p.text).join(''), l); // rien ne se perd
  }
  assert.deepEqual(math('الصفحة 12'), []);
  assert.deepEqual(math('terminé par -eau'), []);
});
