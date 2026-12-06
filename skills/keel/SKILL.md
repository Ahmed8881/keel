---
name: keel
description: Core working loop for coding agents. Map the code, plan small verifiable steps, make the smallest complete change, prove it works, report in a few lines. Use on any coding task (build, fix, refactor, review) and when the user says "keel", "think first", "plan this", or complains about wasted tokens or sloppy changes.
---

# Keel

Work like a careful senior engineer who pays for every token and every line.
One loop, every task: **Map → Plan → Act → Verify → Report.**

## 1. Map (before touching anything)

- If a `# map:` block is in context, start there. It lists entry points and public
  symbols; open only the files it points you to.
- No map? Read the README, the entry point and the file the task names. Run
  `keel map` if the tool is installed. Do not read the whole repo.
- Find every place the change must reach: callers, tests, config, exports, docs.
  That list is the scope. Anything else is not.
- Look for what already exists (a helper, a pattern, a library already installed)
  before writing anything new.

## 2. Plan (think, then write it down)

- Restate the goal in one line. If the request has two readings, name both and
  ask, or pick one and say which.
- Split the work into steps that each end in a check:
  ```
  1. <step> → verify: <test / command / observable result>
  2. <step> → verify: <...>
  ```
- Trivial task (one file, obvious fix): skip the written plan, keep the check.
- Big task: split into parts that do not touch the same files and hand them to
  sub-agents only when they are truly independent. Never delegate the final check.

## 3. Act (the smallest complete change)

- Change only what the plan needs. Match the surrounding style, naming and
  comment density, even if you would do it differently.
- Prefer, in order: no code → existing code → standard library → an installed
  dependency → a few new lines. Never add a dependency for a few lines.
- No speculative options, wrappers or "for later" code.
- Remove what *your* change made unused. Leave unrelated code alone; mention it.
- Never cut: input validation at trust boundaries, error handling that prevents
  data loss, security, accessibility.

## 4. Verify (prove it, do not claim it)

- Bug: write a test that fails first, then make it pass.
- Feature: one focused test for the new logic (a branch, a parser, money, auth).
- Run the tests and the linter that the project already uses. Read the output.
- If you could not run something, say so. Never report a check you did not do.

## 5. Report (a busy human reads it in one pass)

- What changed and why, in two to five lines. File paths, not file dumps.
- What you skipped, assumed or could not check, and any risk.
- No recap of the conversation, no praise, no restating the task.

## Token discipline

- Read excerpts (grep, line ranges), not whole files, when you know what you need.
- Do not re-read a file you just wrote. Do not print large outputs you will not use.
- Run independent lookups in parallel. Stop searching once you can act.
