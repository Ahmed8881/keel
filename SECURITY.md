# Security policy

## Supported versions

Only the latest release on `main` gets security fixes.

## Reporting a vulnerability

Please do **not** open a public issue. Use GitHub's private reporting instead:
**Security → Report a vulnerability** on this repository
(<https://github.com/Ahmed8881/keel/security/advisories/new>).

Include what you found, how to reproduce it, and the impact you expect. You will
get a reply within 7 days, and a fix or a plan within 30 days for confirmed issues.
You will be credited in the release notes unless you ask not to be.

## What keel does on your machine

keel runs inside your coding agent, so here is exactly what it can touch:

- **The SessionStart hook** (`hooks/activate.js`) reads the plugin's own
  `skills/keel/SKILL.md` and the source files of the folder your session opens,
  and prints text for the agent. It writes no files, runs no shell commands
  besides `git ls-files`, and makes **no network requests**. `keel lint` fails
  the build if any hook file imports a network module or calls `fetch`.
- **The CLI** (`bin/keel.js`) only reads files under the folder you pass it.
- **No runtime dependencies.** Nothing is downloaded at install or run time.
- **The benchmark** (`npm run bench`, not part of the plugin) is the only code
  that uses the network: it shallow-clones the public repos listed in
  `benchmarks/run.js` into `.bench-cache/`.

## Repository hardening

- CI and CodeQL workflows run with read-only `contents` permission, with
  GitHub Actions pinned to full commit SHAs.
- Dependabot keeps those pins and any npm packages up to date.
- Secret scanning and push protection are enabled.
