<p align="center">
  <img src="assets/banner.svg" alt="keel: map, plan, act, verify, report" width="900">
</p>

<p align="center">
  <a href="https://github.com/Ahmed8881/keel/actions/workflows/ci.yml"><img src="https://github.com/Ahmed8881/keel/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/Ahmed8881/keel/actions/workflows/codeql.yml"><img src="https://github.com/Ahmed8881/keel/actions/workflows/codeql.yml/badge.svg" alt="CodeQL"></a>
  <img src="https://img.shields.io/badge/dependencies-0-2da44e" alt="zero dependencies">
  <img src="https://img.shields.io/badge/node-%E2%89%A522-339933" alt="node 22+">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license"></a>
</p>

Coding agents tend to fail in the same few ways. They read half the repo before
doing anything, write 200 lines where 20 would do, skip the test, then report
"done" without having run anything.

**keel** is a Claude Code plugin that gives the agent one loop to follow on every task, plus a
map of your codebase at session start, so it begins at the entry points instead
of exploring blind.

```
Map  →  Plan  →  Act  →  Verify  →  Report
 │        │       │        │          └─ 2-5 lines: what changed, what was skipped, risks
 │        │       │        └─ failing test first for bugs; run the suite, read the output
 │        │       └─ smallest complete change; reuse before writing; no speculative code
 │        └─ steps that each end in a check; split work only when it is truly independent
 └─ start from the injected map; read excerpts, not whole files
```

It borrows from two projects I use every day:
[ponytail](https://github.com/DietrichGebert/ponytail) (write the least code that
works) and [andrej-karpathy-skills](https://github.com/forrestchang/andrej-karpathy-skills)
(think before coding, make surgical changes, define success criteria). keel adds the
parts neither has on its own: a **codebase map that costs ~500 tokens**, skills for
**planning, testing, reviewing and committing**, and a benchmark you can rerun yourself.

---

## Contents

- [Install](#install)
- [What you get](#what-you-get)
- [Results](#results)
- [The CLI](#the-cli)
- [How it works](#how-it-works)
- [Security](#security)
- [Fork it, hack on it](#fork-it-hack-on-it)
- [Credits](#credits)

## Install

**Claude Code** (plugin, recommended). Run these inside a Claude Code session:

```text
/plugin marketplace add Ahmed8881/keel
/plugin install keel@keel
```

Start a new session. You should see `Loading keel...` and the agent will have the
loop and a map of the folder you opened.

**Cursor, Codex, Copilot, Windsurf or any agent that reads `AGENTS.md`:**

```bash
npx github:Ahmed8881/keel rules >> AGENTS.md
```

**Just the codebase map**, for any repo, with no install:

```bash
npx github:Ahmed8881/keel map path/to/repo
```

To uninstall, run `/plugin uninstall keel@keel`.

## What you get

### Six skills

| Skill | Use it when | What the agent does |
|---|---|---|
| `keel` | always on | Follows the map → plan → act → verify → report loop and keeps token use down |
| `keel-plan` | "plan this", multi-file work | Writes 3 to 7 steps, each with a check, and marks which steps can run in parallel |
| `keel-map` | "explain this repo", onboarding | Traces one flow end to end and gives a reading order a new teammate can follow |
| `keel-test` | bugs, new logic | Writes a failing test first, tests only the risky branches, uses the existing runner |
| `keel-review` | "review this", before a PR | Checks correctness, safety, readability, tests and size; one line per finding, with a fix |
| `keel-commit` | end of a task | Splits work into small commits by intent, with no secrets and green tests at every step |

### A map at session start

When a session opens, the hook gives the agent something like this (real output on
[express](https://github.com/expressjs/express)):

```text
# map: express (7 source files, ~16266 tokens to read in full)
entry: index.js
./  index.js
lib/  application.js: init, defaultConfiguration, handle, use, route, engine +10 | express.js: application, request, response, Route, Router, json +5 | request.js: req, header, accepts, ...
```

Entry points come first, then shared code, then everything else. Each file shows its
**public** symbols only, so private helpers and test files stay out of the way. The
map stays inside a character budget (1500 by default) and cuts long folders short
instead of dropping them.

## Results

All numbers below come from `npm run bench` and `npm run charts`, run on
2026-12-06. The exact commit of every repo is in
[`benchmarks/results.json`](benchmarks/results.json).

### Tokens to understand a codebase

<img src="assets/bench-tokens.svg" alt="Bar chart: tokens to read every source file vs. tokens for the keel map, per repo" width="760">

| Repo | Language | Source files | Read every file | keel map | Smaller by |
|---|---|---:|---:|---:|---:|
| express | JavaScript | 7 | 16,266 | 128 | 127× |
| flask | Python | 24 | 89,979 | 310 | 290× |
| requests | Python | 20 | 55,666 | 220 | 253× |
| fastapi | Python | 76 | 253,588 | 517 | 490× |
| gin | Go | 58 | 59,949 | 517 | 116× |
| ripgrep | Rust | 82 | 445,899 | 517 | 862× |
| ponytail | JavaScript | 35 | 103,990 | 517 | 201× |
| keel | JavaScript | 9 | 5,682 | 107 | 53× |

### How much the map shows at a glance

The ratios above mostly reflect the budget: the map is capped at ~500 tokens on purpose,
so a bigger repo always gives a bigger ratio. The fairer question is how much of the repo
the agent can see without opening a file.

<img src="assets/bench-coverage.svg" alt="Bar chart: share of source files named in the map, per repo" width="760">

Small and medium repos are mostly or fully covered. On fastapi (76 files) the map names a
third of the files at the default budget, so the agent knows where to look and
opens the rest on demand. `keel map --budget 6000` covers more if you can spend it.

### Tests

<img src="assets/tests.svg" alt="Bar chart: passing and failing tests per test file" width="760">

```bash
npm test     # node --test: map, hook, lint, CLI and chart suites
npm run lint # keel checks its own manifests, skills and hooks
```

CI runs the suite, the linter and smoke tests of the CLI and the hook on **Linux, Windows
and macOS** with **Node 22 and 24**. Beyond unit tests, I checked the plugin against
Claude Code itself:

- `claude plugin validate` passes for both the plugin and the marketplace manifest.
- `claude plugin details keel` lists 6 skills and 1 hook. The fixed cost per session is about
  616 tokens of skill descriptions, plus about 1,050 from the hook (670 for the rules and
  at most about 375 for the map). That is less than reading two average source files.
- In a real `claude -p` session, the model quoted the injected map back word for word.

### What is not measured (yet)

The benchmark measures the map, which is deterministic. It does **not** measure how
the skills change the agent's own output (diff size, test rate, task success). That
needs paired agent runs graded on real tasks, and it is the next thing on the
roadmap. `claude plugin eval` is the planned harness.

## The CLI

```text
keel map [dir] [--budget N]   Entry points and public symbols, within N chars (default 2000)
keel cost [dir]               Tokens to read every source file vs. tokens for the map
keel lint [dir]               Check a plugin's manifests, skills and hooks
keel rules                    Print the keel loop (paste into AGENTS.md or .cursorrules)
```

```console
$ npx github:Ahmed8881/keel cost .bench-cache/flask
source files:        24
read every file:     ~89979 tokens
keel map:            ~310 tokens (0.3% of a full read)
```

`keel lint` is useful for any Claude Code plugin, not only this one. It checks that
manifests parse, that skill names match their folders, that descriptions are long
enough for the agent to route on, and that no hook imports a network module.

## How it works

```text
keel/
├── .claude-plugin/   plugin.json + marketplace.json (what /plugin install reads)
├── skills/           six SKILL.md files: the behavior, in plain prose
├── hooks/
│   ├── hooks.json    SessionStart → activate.js
│   └── activate.js   emits the keel loop + the project map as session context
├── lib/
│   ├── files.js      source discovery: git ls-files, bounded walk fallback
│   ├── map.js        per-language symbol extraction, ranking, budgeting
│   ├── lint.js       plugin validator
│   ├── chart.js      dependency-free SVG bar charts (the ones in this README)
│   ├── rules.js      single source of the rules text
│   └── tokens.js     ~4 chars per token estimate
├── bin/keel.js       the CLI
├── benchmarks/       run.js (clone + measure) and charts.js (render)
└── tests/            node:test suites + a multi-language fixture repo
```

```mermaid
flowchart LR
    A[Session starts] --> B[hooks/activate.js]
    B --> C[skills/keel/SKILL.md<br/>the loop]
    B --> D[lib/map.js<br/>git ls-files → symbols → budget]
    C --> E[additionalContext]
    D --> E
    E --> F[Agent starts at entry points,<br/>plans, acts small, verifies]
```

Design choices, and why:

- **Regex, not a parser.** Zero dependencies and it handles 11 languages (Python, JS/TS, Go,
  Rust, Ruby, Java, Kotlin, C#, PHP, Swift) in about 150 lines. It misses nested and dynamic definitions. If the map ever needs to be
  exact, tree-sitter is the upgrade, and the code marks that limit with a `shortcut:` comment.
- **The skill file is the single source of the rules.** The hook, the CLI and
  `AGENTS.md` users all get the same text, so they cannot drift apart.
- **The hook never fails the session.** Bad input, a missing folder or a broken map
  all degrade to "rules only". The tests cover each of those cases.

## Security

keel runs inside your agent, so it is built to be boring:

- **No runtime dependencies.** Nothing is downloaded when you install or run it.
- **No network in the plugin.** The hook only reads local files and runs
  `git ls-files`. `keel lint` fails CI if any hook imports `http`, `https`, `net`,
  `tls` or `dgram`, or calls `fetch`.
- **No writes.** The hook and the CLI only read files.
- **Hardened repo.** Workflows use read-only permissions and SHA-pinned actions;
  CodeQL runs `security-and-quality` queries; Dependabot, secret scanning and push
  protection are on.

Found a vulnerability? Please report it privately; see [SECURITY.md](SECURITY.md).

## Fork it, hack on it

```bash
# fork on GitHub, then:
git clone https://github.com/<you>/keel.git
cd keel
npm test                      # no npm install needed: zero dependencies
npm run lint

# try your local copy in Claude Code without installing it
claude --plugin-dir .

# change the map? prove it:
npm run bench && npm run charts
```

Ideas that would help: more languages in `lib/map.js`, an agent-level eval suite, and
skills for other parts of the workflow (migrations, debugging). Read
[CONTRIBUTING.md](CONTRIBUTING.md) first. The short version is small PRs, a failing
test first, and no new dependencies.

## Credits

- [ponytail](https://github.com/DietrichGebert/ponytail) by Dietrich Gebert gave keel
  the "least code that works" ladder and the idea of a codebase map in the hook.
- [andrej-karpathy-skills](https://github.com/forrestchang/andrej-karpathy-skills) by
  forrestchang, based on
  [Andrej Karpathy's notes](https://x.com/karpathy/status/2015883857489522876) on LLM
  coding pitfalls: think before coding, surgical changes, goal-driven execution.

keel is an independent project and is not affiliated with Anthropic or with either project above.

## License

[MIT](LICENSE) © 2026 M Ahmed Butt
