'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { barChart, escapeXml } = require('../lib/chart');

const widths = (svg) => [...svg.matchAll(/<rect x="\d+" y="\d+" width="(\d+)" height="16"/g)].map((m) => Number(m[1]));

test('bar widths are proportional to values', () => {
  const svg = barChart({ title: 't', series: ['a', 'b'], rows: [{ label: 'r', values: [100, 50] }] });
  const [big, half] = widths(svg);
  assert.ok(Math.abs(big / 2 - half) <= 1, `${big} vs ${half}`);
});

test('zero gets no bar, tiny non-zero still shows', () => {
  const svg = barChart({ title: 't', series: ['a', 'b', 'c'], rows: [{ label: 'r', values: [100000, 1, 0] }] });
  const [, tiny, zero] = widths(svg);
  assert.equal(tiny, 2);
  assert.equal(zero, 0);
});

test('all-zero data does not divide by zero', () => {
  const svg = barChart({ title: 't', series: ['a'], rows: [{ label: 'r', values: [0] }] });
  assert.ok(!svg.includes('NaN'));
});

test('labels are escaped and the svg is well formed', () => {
  const svg = barChart({ title: 'A & B', series: ['<s>'], rows: [{ label: '"x" <y>', values: [3] }] });
  assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(svg.trim().endsWith('</svg>'));
  assert.ok(!/<s>|<y>/.test(svg));
  assert.ok(svg.includes('A &amp; B'));
  assert.equal(escapeXml(`<'&">`), '&lt;&apos;&amp;&quot;&gt;');
});

test('custom formatting is used for value labels', () => {
  const svg = barChart({ title: 't', series: ['a'], rows: [{ label: 'r', values: [0.5] }], format: (v) => `${v * 100}%` });
  assert.ok(svg.includes('>50%<'));
});

test('empty rows are rejected', () => {
  assert.throws(() => barChart({ title: 't', series: ['a'], rows: [] }), /at least one row/);
});

test('custom colors replace the default palette', () => {
  const svg = barChart({ title: 't', series: ['a', 'b'], rows: [{ label: 'r', values: [1, 2] }], colors: ['#111111', '#222222'] });
  assert.ok(svg.includes('fill="#111111"') && svg.includes('fill="#222222"'));
  assert.ok(!svg.includes('#8b949e'));
});
