'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const SAMPLE = path.join(__dirname, 'fixtures', 'sample');

// Run the hook exactly as Claude Code does: the hooks.json command, with the plugin root
// in the environment and the session JSON on stdin.
function runHook(input, env = {}) {
  const { command } = require('../hooks/hooks.json').hooks.SessionStart[0].hooks[0];
  const script = command.match(/^node -e "(.*)"$/)[1];
  const res = spawnSync(process.execPath, ['-e', script], {
    input: typeof input === 'string' ? input : JSON.stringify(input),
    env: { ...process.env, CLAUDE_PLUGIN_ROOT: ROOT, KEEL_MAP_CHARS: '', ...env },
    encoding: 'utf8',
  });
  return res;
}

test('emits SessionStart context with the rules and the project map', () => {
  const res = runHook({ cwd: SAMPLE, hook_event_name: 'SessionStart' });
  assert.equal(res.status, 0, res.stderr);
  const out = JSON.parse(res.stdout).hookSpecificOutput;
  assert.equal(out.hookEventName, 'SessionStart');
  assert.match(out.additionalContext, /^KEEL MODE ACTIVE/);
  assert.match(out.additionalContext, /Map → Plan → Act → Verify → Report/);
  assert.match(out.additionalContext, /# map: sample/);
  assert.ok(!out.additionalContext.includes('name: keel'), 'frontmatter must be stripped');
});

test('KEEL_MAP_CHARS=0 turns the map off but keeps the rules', () => {
  const res = runHook({ cwd: SAMPLE }, { KEEL_MAP_CHARS: '0' });
  const ctx = JSON.parse(res.stdout).hookSpecificOutput.additionalContext;
  assert.match(ctx, /KEEL MODE ACTIVE/);
  assert.ok(!ctx.includes('# map: sample'));
});

test('bad stdin or a missing folder still exits 0 with valid output', () => {
  for (const input of ['not json', { cwd: path.join(SAMPLE, 'nope') }, { cwd: 42 }]) {
    const res = runHook(input);
    assert.equal(res.status, 0, res.stderr);
    assert.match(JSON.parse(res.stdout).hookSpecificOutput.additionalContext, /KEEL MODE ACTIVE/);
  }
});
