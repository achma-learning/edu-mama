'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { dict } = require('../js/i18n.js');
const vars = (s) => (s.match(/\{\w+\}/g) || []).sort();

test('mêmes clés et mêmes variables en français et en arabe', () => {
  assert.deepEqual(Object.keys(dict.ar).sort(), Object.keys(dict.fr).sort());
  for (const k of Object.keys(dict.fr)) assert.deepEqual(vars(dict.ar[k]), vars(dict.fr[k]), k);
});

test('toute clé utilisée dans le code existe', () => {
  const dir = path.join(__dirname, '../js');
  for (const f of fs.readdirSync(dir)) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const m of src.matchAll(/\bt\('(\w+)'(\s*\+)?/g)) {
      if (!m[2]) assert.ok(m[1] in dict.fr, f + ' : ' + m[1]);
      else assert.ok(Object.keys(dict.fr).some((k) => k.startsWith(m[1])), f + ' : ' + m[1] + '…');
    }
  }
});
