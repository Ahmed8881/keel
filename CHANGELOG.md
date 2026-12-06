# Changelog

All notable changes to keel are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-12-06

### Added

- Core `keel` skill: the map → plan → act → verify → report loop.
- Skills `keel-plan`, `keel-map`, `keel-test`, `keel-review` and `keel-commit`.
- SessionStart hook that injects the loop and a budgeted codebase map.
- `keel` CLI: `map`, `cost`, `lint`, `rules`.
- Zero-dependency SVG chart renderer and a token/coverage benchmark on 7 public repos.
- CI on Linux, Windows and macOS; CodeQL; Dependabot; security policy.
