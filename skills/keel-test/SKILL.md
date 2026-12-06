---
name: keel-test
description: Prove a change works with the fewest, sharpest tests - a failing test first for bugs, one focused test per risky branch for features, using the project's existing test runner. Use for "add tests", "is this tested", "fix this bug", "verify", or after any non-trivial change.
---

# Keel test

A test earns its place when it fails if the code breaks. Coverage numbers do not.

## Steps

1. **Find the runner.** Use what the project already has (package.json scripts,
   pytest, go test, cargo test). Never add a framework for one test.
2. **Bug:** write the test that reproduces it, run it, watch it fail for the
   right reason. Then fix the code and watch it pass.
3. **Feature:** test the risky parts: branches, parsers, boundaries (empty,
   zero, one, many, last item), money, auth, data writes. Skip getters,
   framework glue and code that only calls a library.
4. **Shape:** one behavior per test, a name that reads like a sentence, real
   inputs over mocks. Mock only what is slow, random or outside the machine.
5. **Run the whole suite** before you report. Paste the summary line
   (passed / failed), not the full log.

## Report

- Tests added and what each one protects.
- The command you ran and its result.
- Anything left untested on purpose, and why.
