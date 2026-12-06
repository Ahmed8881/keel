#!/usr/bin/env node
'use strict';
// Regenerates the README charts: token and coverage charts from benchmarks/results.json,
// and the test chart by running each test file. Usage: npm run charts

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { barChart } = require('../lib/chart');

const ROOT = path.join(__dirname, '..');
const ASSETS = path.join(ROOT, 'assets');

function write(name, svg) {
  fs.writeFileSync(path.join(ASSETS, name), svg);
  console.log(`wrote assets/${name}`);
}

function benchCharts() {
  const { results, budget, generated } = JSON.parse(fs.readFileSync(path.join(__dirname, 'results.json'), 'utf8'));
  write('bench-tokens.svg', barChart({
    title: 'Tokens to understand a codebase',
    subtitle: `Every source file vs. the keel map (${budget}-char budget). Lower is cheaper. Measured ${generated}.`,
    series: ['Read every source file', 'keel map'],
    rows: results.map((r) => ({ label: `${r.name} (${r.lang})`, values: [r.fullTokens, r.mapTokens] })),
  }));
  write('bench-coverage.svg', barChart({
    title: 'What the map shows at a glance',
    subtitle: 'Share of source files named in the map, with their public symbols.',
    series: ['Source files named in the map'],
    rows: results.map((r) => ({ label: r.name, values: [r.coveragePct] })),
    colors: ['#2f81f7'],
    format: (v) => `${v}%`,
  }));
}

function testChart() {
  const dir = path.join(ROOT, 'tests');
  const rows = fs.readdirSync(dir).filter((f) => f.endsWith('.test.js')).sort().map((file) => {
    const res = spawnSync(process.execPath, ['--test', '--test-reporter=tap', path.join(dir, file)], { encoding: 'utf8' });
    const pass = Number(res.stdout.match(/^# pass (\d+)/m)?.[1] ?? 0);
    const fail = Number(res.stdout.match(/^# fail (\d+)/m)?.[1] ?? 0);
    if (!pass && !fail) throw new Error(`could not read test results for ${file}:\n${res.stderr}`);
    return { label: file.replace('.test.js', ''), values: [pass, fail] };
  });
  const pass = rows.reduce((n, r) => n + r.values[0], 0);
  const fail = rows.reduce((n, r) => n + r.values[1], 0);
  write('tests.svg', barChart({
    title: `Test suite: ${pass} passing, ${fail} failing`,
    subtitle: `node --test, ${process.version}, ${process.platform}`,
    series: ['passing', 'failing'],
    rows,
    colors: ['#2da44e', '#cf222e'],
  }));
  return fail;
}

fs.mkdirSync(ASSETS, { recursive: true });
benchCharts();
process.exitCode = testChart() ? 1 : 0;
