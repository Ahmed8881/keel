'use strict';
const fs = require('fs');
const path = require('path');

// The core skill is the single source of the keel rules: the hook, the CLI and
// AGENTS.md users all get the same text.
function readRules() {
  const skill = fs.readFileSync(path.join(__dirname, '..', 'skills', 'keel', 'SKILL.md'), 'utf8');
  return skill.replace(/^---[\s\S]*?---\s*/, '').trim();
}

module.exports = { readRules };
