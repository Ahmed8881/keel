'use strict';
// Checks a plugin folder the way Claude Code will load it: manifests parse, every skill
// has usable frontmatter, hooks are well formed and stay off the network.

const fs = require('fs');
const path = require('path');

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SEMVER = /^\d+\.\d+\.\d+(-[\w.]+)?$/;
const NETWORK = /require\(\s*['"](node:)?(https?|net|dgram|tls|http2)['"]\s*\)|\bfetch\s*\(/;

function readJson(file, problems) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    problems.push(`${file}: ${e.code === 'ENOENT' ? 'missing' : 'invalid JSON (' + e.message + ')'}`);
    return null;
  }
}

// shortcut: single-line `key: value` frontmatter only; use a YAML parser if skills ever
// need multi-line values.
function parseFrontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return null;
  const data = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([\w-]+):\s*(.*)$/);
    if (kv) data[kv[1]] = kv[2].trim();
  }
  return { data, body: m[2] };
}

function lintManifests(root, problems) {
  const plugin = readJson(path.join(root, '.claude-plugin', 'plugin.json'), problems);
  if (plugin) {
    if (!KEBAB.test(plugin.name || '')) problems.push(`plugin.json: name "${plugin.name}" must be kebab-case`);
    if (!SEMVER.test(plugin.version || '')) problems.push(`plugin.json: version "${plugin.version}" is not semver`);
  }
  const marketPath = path.join(root, '.claude-plugin', 'marketplace.json');
  if (!fs.existsSync(marketPath)) return;
  const market = readJson(marketPath, problems);
  if (!market) return;
  const seen = new Set();
  for (const p of market.plugins || []) {
    if (seen.has(p.name)) problems.push(`marketplace.json: duplicate plugin "${p.name}"`);
    seen.add(p.name);
    if (typeof p.source === 'string' && !fs.existsSync(path.join(root, p.source))) {
      problems.push(`marketplace.json: source "${p.source}" of "${p.name}" does not exist`);
    }
  }
}

function lintSkills(root, problems) {
  const dir = path.join(root, 'skills');
  if (!fs.existsSync(dir)) return 0;
  let count = 0;
  for (const name of fs.readdirSync(dir)) {
    const file = path.join(dir, name, 'SKILL.md');
    if (!fs.existsSync(file)) continue;
    count++;
    const fm = parseFrontmatter(fs.readFileSync(file, 'utf8'));
    const where = `skills/${name}/SKILL.md`;
    if (!fm) { problems.push(`${where}: missing --- frontmatter ---`); continue; }
    const { name: n, description: d = '' } = fm.data;
    if (n !== name) problems.push(`${where}: name "${n}" must match folder "${name}"`);
    if (!KEBAB.test(n || '')) problems.push(`${where}: name must be kebab-case`);
    if (d.length < 40 || d.length > 1024) problems.push(`${where}: description is ${d.length} chars, need 40-1024 so the agent knows when to use it`);
    if (!fm.body.trim()) problems.push(`${where}: empty body`);
  }
  return count;
}

function lintHooks(root, problems) {
  const dir = path.join(root, 'hooks');
  if (!fs.existsSync(dir)) return;
  const config = fs.existsSync(path.join(dir, 'hooks.json')) ? readJson(path.join(dir, 'hooks.json'), problems) : null;
  for (const [event, groups] of Object.entries(config?.hooks || {})) {
    for (const group of groups) {
      for (const h of group.hooks || []) {
        if (h.type !== 'command' || typeof h.command !== 'string' || !h.command) {
          problems.push(`hooks.json: ${event} hook needs type "command" and a command`);
        }
      }
    }
  }
  for (const f of fs.readdirSync(dir).filter((f) => /\.(c|m)?js$/.test(f))) {
    if (NETWORK.test(fs.readFileSync(path.join(dir, f), 'utf8'))) {
      problems.push(`hooks/${f}: uses the network; hooks must stay local`);
    }
  }
}

function lint(root) {
  const problems = [];
  lintManifests(root, problems);
  const skills = lintSkills(root, problems);
  lintHooks(root, problems);
  return { problems, skills };
}

module.exports = { lint, parseFrontmatter };
