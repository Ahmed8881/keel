#!/usr/bin/env node
'use strict';
// SessionStart hook: hands the agent the keel loop plus a map of the current project, so
// it can start from entry points instead of spending tokens exploring.
// Reads only local files, never touches the network, and never fails the session.

const fs = require('fs');
const path = require('path');
const { buildMap } = require('../lib/map');

const ROOT = path.join(__dirname, '..');

function readInput() {
  try {
    return JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
  } catch {
    return {};
  }
}

function rules() {
  const skill = fs.readFileSync(path.join(ROOT, 'skills', 'keel', 'SKILL.md'), 'utf8');
  return skill.replace(/^---[\s\S]*?---\s*/, '').trim();
}

function context(cwd, budget) {
  const parts = ['KEEL MODE ACTIVE', rules()];
  if (budget > 0) {
    try {
      const map = buildMap(cwd, { budget });
      if (map.files) parts.push(map.text);
    } catch {
      // A broken map must never block the session; the rules alone still help.
    }
  }
  return parts.join('\n\n');
}

function main() {
  const input = readInput();
  const cwd = typeof input.cwd === 'string' && input.cwd ? input.cwd : process.cwd();
  // KEEL_MAP_CHARS=0 turns the map off; unset, empty or invalid means the default.
  const raw = process.env.KEEL_MAP_CHARS ? Number(process.env.KEEL_MAP_CHARS) : NaN;
  const budget = Number.isFinite(raw) && raw >= 0 ? raw : 1500;
  const out = { hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: context(cwd, budget) } };
  process.stdout.write(JSON.stringify(out));
}

try {
  main();
} catch {
  // Exit 0 with no output: the session starts normally without keel context.
}
