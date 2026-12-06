#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { buildMap } = require('../lib/map');
const { estimateTokens } = require('../lib/tokens');
const { lint } = require('../lib/lint');
const { readRules } = require('../lib/rules');

const HELP = `keel - keep your coding agent steady

Usage:
  keel map [dir] [--budget N]   Entry points and public symbols, within N chars (default 2000)
  keel cost [dir]               Tokens to read every source file vs. tokens for the map
  keel lint [dir]               Check a plugin's manifests, skills and hooks
  keel rules                    Print the keel loop (paste into AGENTS.md or .cursorrules)
  keel help                     Show this help`;

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--budget') args.budget = Number(argv[++i]);
    else args._.push(argv[i]);
  }
  return args;
}

function fail(message) {
  console.error(`keel: ${message}`);
  return 2;
}

function run(argv) {
  const args = parseArgs(argv);
  const [cmd = 'help', target = '.'] = args._;
  const dir = path.resolve(target);
  if (['map', 'cost', 'lint'].includes(cmd) && !fs.existsSync(dir)) return fail(`no such folder: ${target}`);

  switch (cmd) {
    case 'map': {
      const budget = args.budget ?? 2000;
      if (!Number.isInteger(budget) || budget < 100) return fail('--budget must be a whole number of at least 100');
      console.log(buildMap(dir, { budget }).text);
      return 0;
    }
    case 'cost': {
      const map = buildMap(dir);
      const mapTokens = estimateTokens(map.text);
      const pct = map.sourceTokens ? ((mapTokens / map.sourceTokens) * 100).toFixed(1) : '0.0';
      console.log(`source files:        ${map.files}`);
      console.log(`read every file:     ~${map.sourceTokens} tokens`);
      console.log(`keel map:            ~${mapTokens} tokens (${pct}% of a full read)`);
      return 0;
    }
    case 'lint': {
      const { problems, skills } = lint(dir);
      for (const p of problems) console.error(`✗ ${p}`);
      if (problems.length) return 1;
      console.log(`✓ ${skills} skill(s), manifests and hooks look good`);
      return 0;
    }
    case 'rules': {
      console.log(readRules());
      return 0;
    }
    case 'help':
    case '--help':
    case '-h':
      console.log(HELP);
      return 0;
    default:
      return fail(`unknown command "${cmd}"\n\n${HELP}`);
  }
}

if (require.main === module) process.exitCode = run(process.argv.slice(2));

module.exports = { run };
