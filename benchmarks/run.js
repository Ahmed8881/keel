#!/usr/bin/env node
'use strict';
// Token benchmark: for each public repo, compare the tokens an agent spends reading every
// source file with the tokens of the keel map. Shallow-clones into .bench-cache/ and
// writes benchmarks/results.json. Usage: npm run bench
// Clones the latest default branch; results.json records the exact commit measured.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { buildMap } = require('../lib/map');
const { estimateTokens } = require('../lib/tokens');
const { listSourceFiles } = require('../lib/files');

const REPOS = [
  { name: 'express', url: 'https://github.com/expressjs/express', lang: 'JavaScript' },
  { name: 'flask', url: 'https://github.com/pallets/flask', lang: 'Python' },
  { name: 'requests', url: 'https://github.com/psf/requests', lang: 'Python' },
  { name: 'fastapi', url: 'https://github.com/fastapi/fastapi', lang: 'Python' },
  { name: 'gin', url: 'https://github.com/gin-gonic/gin', lang: 'Go' },
  { name: 'ripgrep', url: 'https://github.com/BurntSushi/ripgrep', lang: 'Rust' },
  { name: 'ponytail', url: 'https://github.com/DietrichGebert/ponytail', lang: 'JavaScript' },
];
const CACHE = path.join(__dirname, '..', '.bench-cache');
const BUDGET = 2000;

function git(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function checkout({ name, url }) {
  const dir = path.join(CACHE, name);
  if (!fs.existsSync(dir)) git(['clone', '--depth', '1', '--quiet', url, dir]);
  return { dir, sha: git(['rev-parse', '--short', 'HEAD'], dir) };
}

// Share of source files the map names, i.e. what the agent can see without opening anything.
function coverage(dir, mapText) {
  // Map lines look like "dir/  a.js: x, y | b.js"; collect every "dir/a.js" they name.
  const named = new Set();
  for (const line of mapText.split('\n')) {
    const m = line.match(/^(\S+\/) {2}(.*)$/);
    if (!m) continue;
    const prefix = m[1] === './' ? '' : m[1];
    for (const part of m[2].split(' | ')) named.add(prefix + part.split(':')[0].trim());
  }
  const files = listSourceFiles(dir);
  const shown = files.filter((rel) => named.has(rel));
  return files.length ? Math.round((shown.length / files.length) * 100) : 0;
}

function measure(repo) {
  const { dir, sha } = repo.dir ? repo : checkout(repo);
  const t0 = process.hrtime.bigint();
  const map = buildMap(dir, { budget: BUDGET });
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  const mapTokens = estimateTokens(map.text);
  return {
    name: repo.name, lang: repo.lang, sha, files: map.files,
    fullTokens: map.sourceTokens, mapTokens,
    reduction: Number((map.sourceTokens / mapTokens).toFixed(1)),
    coveragePct: coverage(dir, map.text),
    mapMs: Math.round(ms),
  };
}

function main() {
  fs.mkdirSync(CACHE, { recursive: true });
  const results = REPOS.map((r) => {
    process.stderr.write(`measuring ${r.name}...\n`);
    return measure(r);
  });
  results.push(measure({ name: 'keel', lang: 'JavaScript', dir: path.join(__dirname, '..'), sha: git(['rev-parse', '--short', 'HEAD']) }));
  const out = { generated: new Date().toISOString().slice(0, 10), budget: BUDGET, node: process.version, results };
  fs.writeFileSync(path.join(__dirname, 'results.json'), JSON.stringify(out, null, 2) + '\n');
  console.table(results);
}

main();
