'use strict';
// Codebase map: entry points first, then each folder's files with their public symbols,
// inside a character budget. Gives an agent (or a new teammate) a reading order without
// opening every file.
//
// shortcut: regex per language, not a parser. Misses nested and dynamic definitions;
// switch to tree-sitter if the map ever needs to be exact.

const fs = require('fs');
const path = require('path');
const { listSourceFiles } = require('./files');
const { estimateTokens } = require('./tokens');

const MAX_FILE_BYTES = 1024 * 1024;
const MAX_SYMBOLS = 6;
const SHARED = /(^|\/)(lib|libs|src|core|common|shared|utils?|helpers?|services?|api|models?|components?|hooks?)(\/|$)/i;
const ENTRY = /(^|\/)(main|index|app|cli|server|manage|__main__)\.[a-z]+$/;

const PATTERNS = {
  py: [/^(?:async\s+)?def\s+([A-Za-z]\w*)/gm, /^class\s+([A-Za-z]\w*)/gm],
  // Exports only; files with no exports fall back to JS_TOP_LEVEL below.
  js: [
    /^export\s+(?:default\s+)?(?:async\s+)?(?:function\*?|class|const|let|var|interface|type|enum)\s+([A-Za-z_$][\w$]*)/gm,
    /^(?:module\.)?exports\.([A-Za-z_$][\w$]*)\s*=/gm,
    /^(?:exports\s*=\s*)?module\.exports\s*=\s*([A-Za-z_$][\w$]*)\s*;?\s*$/gm,
    // CommonJS API objects: app.use = function ..., View.prototype.render = function ...
    /^[A-Za-z_$][\w$]*(?:\.prototype)?\.([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?function/gm,
  ],
  go: [/^func\s+(?:\([^)]*\)\s*)?([A-Z]\w*)/gm, /^type\s+([A-Z]\w*)/gm],
  rs: [/^pub\s+(?:async\s+)?(?:fn|struct|enum|trait|type)\s+(\w+)/gm],
  rb: [/^\s*(?:def|class|module)\s+([A-Za-z][\w.]*)/gm],
  jvm: [/^\s*(?:public\s+|internal\s+)?(?:static\s+|final\s+|abstract\s+|sealed\s+|data\s+)*(?:class|interface|enum|record|object|struct)\s+(\w+)/gm],
};
const JS_TOP_LEVEL = [/^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/gm, /^class\s+([A-Za-z_$][\w$]*)/gm];
const LANG = {
  py: 'py', js: 'js', jsx: 'js', mjs: 'js', cjs: 'js', ts: 'js', tsx: 'js',
  go: 'go', rs: 'rs', rb: 'rb', java: 'jvm', kt: 'jvm', cs: 'jvm', php: 'jvm', swift: 'jvm',
};

function extractSymbols(source, ext) {
  const lang = LANG[ext];
  if (!lang) return [];
  const names = new Set();
  for (const re of PATTERNS[lang]) {
    for (const m of source.matchAll(re)) names.add(m[1]);
  }
  if (lang === 'js') {
    // CommonJS: module.exports = { a, b: c }
    const m = source.match(/^module\.exports\s*=\s*\{([^}]*)\}/m);
    if (m) for (const part of m[1].split(',')) {
      const name = part.split(':')[0].trim();
      if (/^[A-Za-z_$][\w$]*$/.test(name)) names.add(name);
    }
    if (!names.size) for (const re of JS_TOP_LEVEL) for (const hit of source.matchAll(re)) names.add(hit[1]);
  }
  return [...names].filter((n) => !n.startsWith('_'));
}

function readSafe(file) {
  let fd;
  try {
    // Stat and read through one descriptor, so the size check applies to what is read.
    fd = fs.openSync(file, 'r');
    if (fs.fstatSync(fd).size > MAX_FILE_BYTES) return null;
    return fs.readFileSync(fd, 'utf8');
  } catch {
    return null;
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

function packageEntries(root) {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    const bins = typeof pkg.bin === 'string' ? [pkg.bin] : Object.values(pkg.bin || {});
    return [pkg.main, ...bins].filter((p) => typeof p === 'string').map((p) => p.replace(/^\.\//, ''));
  } catch {
    return [];
  }
}

function findEntries(root, files) {
  const fromPkg = packageEntries(root).filter((p) => files.includes(p));
  const byName = files.filter((f) => ENTRY.test(f) && f.split('/').length <= 3);
  return [...new Set([...fromPkg, ...byName])];
}

// Lower rank = read first: entry folders, then shared code, then the rest by depth.
function folderRank(dir, entryDirs) {
  if (entryDirs.has(dir)) return 0;
  if (SHARED.test(dir + '/')) return 1;
  return 2 + dir.split('/').length;
}

function scan(root) {
  const files = listSourceFiles(root);
  const folders = new Map();
  let chars = 0;
  for (const rel of files) {
    const text = readSafe(path.join(root, rel));
    if (text === null) continue;
    chars += text.length;
    const dir = path.posix.dirname(rel);
    if (!folders.has(dir)) folders.set(dir, []);
    folders.get(dir).push({ name: path.posix.basename(rel), symbols: extractSymbols(text, rel.split('.').pop()) });
  }
  return { files, folders, chars };
}

function formatFolder(dir, entries) {
  const parts = entries.map(({ name, symbols }) => {
    if (!symbols.length) return name;
    const shown = symbols.slice(0, MAX_SYMBOLS).join(', ');
    const more = symbols.length > MAX_SYMBOLS ? ` +${symbols.length - MAX_SYMBOLS}` : '';
    return `${name}: ${shown}${more}`;
  });
  return `${dir === '.' ? './' : dir + '/'}  ${parts.join(' | ')}`;
}

function buildMap(root, { budget = 2000 } = {}) {
  const { files, folders, chars } = scan(root);
  const entries = findEntries(root, files);
  const entryDirs = new Set(entries.map((f) => path.posix.dirname(f)));
  const header = `# map: ${path.basename(path.resolve(root))} (${files.length} source files, ~${estimateTokens(chars)} tokens to read in full)`;
  const lines = [header];
  if (entries.length) lines.push(`entry: ${entries.slice(0, 8).join(', ')}`);

  const ordered = [...folders.keys()].sort((a, b) => folderRank(a, entryDirs) - folderRank(b, entryDirs) || a.localeCompare(b));
  let used = lines.join('\n').length;
  let skipped = 0;
  for (const dir of ordered) {
    let line = formatFolder(dir, folders.get(dir));
    // Cut long folders instead of dropping them, and cap each one so a single big folder
    // cannot crowd out the rest of the map.
    const room = Math.min(budget - used - 1, Math.max(200, Math.floor(budget * 0.4)));
    if (line.length > room) {
      if (room < 80) { skipped++; continue; }
      line = line.slice(0, room - 2) + ' …';
    }
    lines.push(line);
    used += line.length + 1;
  }
  if (skipped) lines.push(`… ${skipped} more folder(s) not shown; run \`keel map --budget N\` for more`);
  return { text: lines.join('\n'), files: files.length, sourceTokens: estimateTokens(chars), entries };
}

module.exports = { buildMap, extractSymbols, findEntries };
