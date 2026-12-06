---
name: keel-map
description: Understand an unfamiliar codebase fast and explain it like a human would - entry points, main flows, where data goes, and the order to read files in. Uses the zero-dependency `keel map` command to avoid reading every file. Use for "explain this repo", "where do I start", "how does X work", onboarding, or before a change in code you have not seen.
---

# Keel map

Goal: a reading order and a mental model, at a fraction of the tokens of
reading everything.

## Steps

1. **Map.** Use the `# map:` block in context, or run:
   ```
   npx github:Ahmed8881/keel map . --budget 3000
   ```
   It prints entry points first, then each folder with its public symbols, and
   the token cost of reading the whole source.
2. **Frame.** Read the README and the manifest (package.json, pyproject.toml,
   go.mod, Cargo.toml). Note the language, framework, how it runs and how it is
   tested.
3. **Trace one flow end to end.** Pick the main path (a request, a CLI command,
   a job). Follow it from the entry point through the layers. Read only the
   functions on that path.
4. **Explain in this shape:**
   - *What it is:* one sentence.
   - *How it runs:* entry point → main modules → storage / output.
   - *Reading order:* five to ten files, each with one line on why.
   - *Where to change things:* "to add X, touch Y and Z".
   - *Sharp edges:* surprising code, missing tests, risky areas.
   - *Not read:* the parts you skipped.

Write for a new teammate: plain words, short lines, real file paths. No
marketing adjectives, no guessing. Mark anything you inferred but did not read.
