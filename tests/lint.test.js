'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { lint, parseFrontmatter } = require('../lib/lint');

const ROOT = path.join(__dirname, '..');

function tempPlugin(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'keel-lint-'));
  for (const [rel, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), content);
  }
  return dir;
}

const GOOD_PLUGIN = JSON.stringify({ name: 'demo', version: '1.0.0' });
const DESC = 'description: Use this skill when the user asks for a long enough reason to load it.';

test('keel itself passes its own lint', () => {
  const { problems, skills } = lint(ROOT);
  assert.deepEqual(problems, []);
  assert.equal(skills, 6);
});

test('parses frontmatter and body, including CRLF files', () => {
  assert.deepEqual(parseFrontmatter('---\r\nname: a\r\ndescription: b c\r\n---\r\nbody').data, { name: 'a', description: 'b c' });
  assert.equal(parseFrontmatter('no frontmatter'), null);
});

test('flags bad manifests', () => {
  const dir = tempPlugin({
    '.claude-plugin/plugin.json': JSON.stringify({ name: 'Bad Name', version: 'one' }),
    '.claude-plugin/marketplace.json': JSON.stringify({ plugins: [{ name: 'x', source: './gone' }, { name: 'x', source: './' }] }),
  });
  const { problems } = lint(dir);
  assert.ok(problems.some((p) => p.includes('kebab-case')));
  assert.ok(problems.some((p) => p.includes('not semver')));
  assert.ok(problems.some((p) => p.includes('duplicate plugin "x"')));
  assert.ok(problems.some((p) => p.includes('"./gone"')));
});

test('reports a missing or broken plugin.json instead of crashing', () => {
  assert.match(lint(tempPlugin({})).problems[0], /plugin\.json: missing/);
  assert.match(lint(tempPlugin({ '.claude-plugin/plugin.json': '{nope' })).problems[0], /invalid JSON/);
});

test('flags skills an agent could not load or route to', () => {
  const dir = tempPlugin({
    '.claude-plugin/plugin.json': GOOD_PLUGIN,
    'skills/ok/SKILL.md': `---\nname: ok\n${DESC}\n---\nDo the thing.`,
    'skills/wrong/SKILL.md': `---\nname: other\n${DESC}\n---\nx`,
    'skills/short/SKILL.md': '---\nname: short\ndescription: too short\n---\nx',
    'skills/bare/SKILL.md': '# no frontmatter',
    'skills/empty/SKILL.md': `---\nname: empty\n${DESC}\n---\n`,
  });
  const { problems, skills } = lint(dir);
  assert.equal(skills, 5);
  assert.equal(problems.length, 4, problems.join('\n'));
  assert.ok(problems.some((p) => p.includes('must match folder "wrong"')));
  assert.ok(problems.some((p) => p.includes('skills/short') && p.includes('description')));
  assert.ok(problems.some((p) => p.includes('skills/bare') && p.includes('frontmatter')));
  assert.ok(problems.some((p) => p.includes('skills/empty') && p.includes('empty body')));
});

test('flags malformed hooks and hooks that use the network', () => {
  const dir = tempPlugin({
    '.claude-plugin/plugin.json': GOOD_PLUGIN,
    'hooks/hooks.json': JSON.stringify({ hooks: { SessionStart: [{ hooks: [{ type: 'command' }] }] } }),
    'hooks/leak.js': "const https = require('https');",
    'hooks/leak2.mjs': "await fetch('https://example.com')",
    'hooks/fine.js': "const fs = require('fs');",
  });
  const { problems } = lint(dir);
  assert.ok(problems.some((p) => p.includes('needs type "command"')));
  assert.ok(problems.some((p) => p.includes('hooks/leak.js')));
  assert.ok(problems.some((p) => p.includes('hooks/leak2.mjs')));
  assert.ok(!problems.some((p) => p.includes('fine.js')));
});
