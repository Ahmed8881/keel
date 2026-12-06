'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { spawnSync } = require('child_process');

const BIN = path.join(__dirname, '..', 'bin', 'keel.js');
const SAMPLE = path.join(__dirname, 'fixtures', 'sample');

function keel(...args) {
  const res = spawnSync(process.execPath, [BIN, ...args], { encoding: 'utf8' });
  return { code: res.status, out: res.stdout, err: res.stderr };
}

test('help is the default command', () => {
  const { code, out } = keel();
  assert.equal(code, 0);
  assert.match(out, /Usage:/);
  assert.equal(keel('--help').out, out);
});

test('map prints the project map', () => {
  const { code, out } = keel('map', SAMPLE);
  assert.equal(code, 0);
  assert.match(out, /^# map: sample/);
  assert.match(out, /entry: src\/index\.js/);
});

test('map rejects a bad budget', () => {
  for (const b of ['abc', '5', '1.5']) {
    const { code, err } = keel('map', SAMPLE, '--budget', b);
    assert.equal(code, 2);
    assert.match(err, /--budget/);
  }
});

test('cost compares a full read with the map', () => {
  const { code, out } = keel('cost', SAMPLE);
  assert.equal(code, 0);
  assert.match(out, /source files:\s+4/);
  assert.match(out, /keel map:\s+~\d+ tokens \(\d+\.\d% of a full read\)/);
});

test('lint passes on keel and fails with exit 1 on a broken plugin', () => {
  assert.equal(keel('lint', path.join(__dirname, '..')).code, 0);
  const bad = keel('lint', SAMPLE);
  assert.equal(bad.code, 1);
  assert.match(bad.err, /plugin\.json: missing/);
});

test('rules prints the loop without frontmatter', () => {
  const { code, out } = keel('rules');
  assert.equal(code, 0);
  assert.match(out, /^# Keel/);
});

test('unknown commands and missing folders exit 2', () => {
  assert.equal(keel('frobnicate').code, 2);
  assert.match(keel('map', path.join(SAMPLE, 'nope')).err, /no such folder/);
});
