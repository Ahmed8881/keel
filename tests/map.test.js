'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { buildMap, extractSymbols } = require('../lib/map');
const { listSourceFiles } = require('../lib/files');
const { estimateTokens } = require('../lib/tokens');

const SAMPLE = path.join(__dirname, 'fixtures', 'sample');

test('lists source files and skips vendored, test and spec files', () => {
  const files = listSourceFiles(SAMPLE);
  assert.deepEqual(files, ['cli.js', 'cmd/tool/main.go', 'src/index.js', 'src/utils/math.py']);
});

test('extracts public symbols per language and hides private ones', () => {
  assert.deepEqual(extractSymbols('def add(a):\n  pass\nclass V:\n  def m(self): pass\ndef _p(): pass', 'py'), ['add', 'V']);
  assert.deepEqual(extractSymbols('export function a() {}\nexport const B = 1\nfunction local() {}', 'ts'), ['a', 'B']);
  assert.deepEqual(extractSymbols('function a() {}\nmodule.exports = { a, b: a }', 'js'), ['a', 'b']);
  assert.deepEqual(extractSymbols('function onlyLocal() {}\nclass K {}', 'js'), ['onlyLocal', 'K']);
  assert.deepEqual(extractSymbols('func Run() {}\nfunc private() {}\ntype Cfg struct{}', 'go'), ['Run', 'Cfg']);
  assert.deepEqual(extractSymbols('pub fn go() {}\nfn hidden() {}', 'rs'), ['go']);
  assert.deepEqual(extractSymbols('anything', 'txt'), []);
});

test('map puts entry points first and lists every folder', () => {
  const map = buildMap(SAMPLE);
  const lines = map.text.split('\n');
  assert.match(lines[0], /^# map: sample \(4 source files, ~\d+ tokens to read in full\)$/);
  assert.equal(lines[1], 'entry: src/index.js, cli.js, cmd/tool/main.go');
  assert.ok(map.text.includes('src/utils/  math.py: add, Vector'));
  assert.ok(map.text.includes('./  cli.js: main, helper'));
  assert.ok(!map.text.includes('vendor'));
  assert.ok(!map.text.includes('_hidden'));
});

test('map respects its character budget and says what it dropped', () => {
  const map = buildMap(SAMPLE, { budget: 160 });
  const body = map.text.split('\n').slice(0, -1).join('\n');
  assert.ok(body.length <= 160, `body is ${body.length} chars`);
  assert.match(map.text, /more folder\(s\) not shown/);
});

test('a long folder is cut, not dropped, so entry folders always show', () => {
  const fs = require('fs');
  const os = require('os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'keel-map-'));
  fs.mkdirSync(path.join(dir, 'app'));
  const many = Array.from({ length: 80 }, (_, i) => `def handler_number_${i}(): pass`).join('\n');
  for (let i = 0; i < 10; i++) fs.writeFileSync(path.join(dir, 'app', `mod${i}.py`), many);
  fs.writeFileSync(path.join(dir, 'app', 'main.py'), 'def run(): pass');
  const map = buildMap(dir, { budget: 400 });
  assert.match(map.text, /\napp\/  main\.py: run \| mod0\.py: handler_number_0/);
  assert.match(map.text, / …$/m);
  assert.ok(map.text.length <= 400, `${map.text.length} chars`);
});

test('map of a missing folder is empty, not a crash', () => {
  const map = buildMap(path.join(SAMPLE, 'does-not-exist'));
  assert.equal(map.files, 0);
});

test('token estimate is ~4 chars per token, rounded up', () => {
  assert.equal(estimateTokens(''), 0);
  assert.equal(estimateTokens('abcd'), 1);
  assert.equal(estimateTokens('abcde'), 2);
  assert.equal(estimateTokens(400), 100);
});
