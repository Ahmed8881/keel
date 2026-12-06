'use strict';
// List a project's source files: `git ls-files` when the folder is a repo (respects
// .gitignore for free), otherwise a bounded directory walk.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const MAX_FILES = 5000;
const SOURCE = /\.(py|js|jsx|mjs|cjs|ts|tsx|go|rs|rb|java|kt|cs|php|swift)$/;
const SKIP_DIR = /(^|\/)(node_modules|\.git|dist|build|out|vendor|venv|\.venv|__pycache__|coverage|\.next|target|fixtures|tests?|__tests__|spec|examples?|docs?|docs_src)(\/|$)/;
const SKIP_FILE = /(^|\/)(test_[^/]*|[^/]*(_test|\.test|\.spec|\.min|\.d|\.gen)\.[a-z]+)$/;

function isSource(rel) {
  return SOURCE.test(rel) && !SKIP_DIR.test(rel) && !SKIP_FILE.test(rel);
}

function gitFiles(root) {
  // 64 MiB: big repos overflow Node's 1 MiB default buffer.
  const out = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], {
    cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024,
  });
  return out.split('\n').filter(Boolean);
}

function walk(root) {
  const found = [];
  const stack = [''];
  while (stack.length && found.length < MAX_FILES) {
    const dir = stack.pop();
    let entries;
    try { entries = fs.readdirSync(path.join(root, dir), { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      const rel = dir ? `${dir}/${e.name}` : e.name;
      if (e.isDirectory() && !SKIP_DIR.test(rel + '/') && !e.name.startsWith('.')) stack.push(rel);
      else if (e.isFile()) found.push(rel);
    }
  }
  return found;
}

function listSourceFiles(root) {
  let all;
  try { all = gitFiles(root); } catch { all = walk(root); }
  return all.filter(isSource).sort().slice(0, MAX_FILES);
}

module.exports = { listSourceFiles, isSource };
