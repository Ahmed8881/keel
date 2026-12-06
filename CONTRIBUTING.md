# Contributing

Thanks for helping. keel follows its own rules, so contributions should too:
small, verified, easy to read.

## Setup

```bash
git clone https://github.com/<you>/keel.git
cd keel
npm test          # 30+ tests, no install step: there are no dependencies
npm run lint      # validates manifests, skills and hooks
```

Requires Node 22 or newer and git.

## Making a change

1. Open an issue first for anything bigger than a bug fix, so we agree on scope.
2. Branch from `main`: `git checkout -b fix/short-name`.
3. Write the failing test first (`tests/*.test.js`, `node:test`), then the fix.
4. Keep commits small and use [Conventional Commits](https://www.conventionalcommits.org):
   `feat:`, `fix:`, `test:`, `docs:`, `refactor:`, `ci:`, `bench:`.
5. Run `npm test && npm run lint` before you push.
6. Open a pull request and fill in the template.

## Ground rules

- **No runtime dependencies.** The plugin runs in other people's agents; every
  dependency is attack surface. Use the Node standard library.
- **Hooks stay local.** No network, no file writes, never fail the session.
- **Skills are prose for an agent.** Short, imperative, checkable. Run
  `npm run lint` to make sure the frontmatter loads.
- **Benchmark claims must be reproducible.** If you change the map, rerun
  `npm run bench && npm run charts` and commit the new results.

## Editing a skill

Each skill lives in `skills/<name>/SKILL.md`. The `name` must match the folder,
and the `description` (40 to 1024 characters) is what the agent uses to decide
when to load it, so say *when* to use it, not just what it is.
