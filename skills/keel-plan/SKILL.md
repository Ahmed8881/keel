---
name: keel-plan
description: Turn a vague or large coding request into a short plan of small steps, each with a check that proves it is done. Decides what to do in parallel and what to hand to sub-agents. Use for "plan this", "break this down", "how should we build X", multi-file features, or before any change that touches more than a few files.
---

# Keel plan

A plan is only useful if each step can be checked. Write the shortest plan that
gets the task done and nothing more.

## Steps

1. **Goal.** One sentence, in the user's terms. Add the success test:
   "done when <observable result>".
2. **Unknowns.** List what you do not know yet. Answer each by reading code
   (cheap) before asking the user (expensive). Ask only about real choices
   that change the result, and offer a recommended default.
3. **Scope.** Files and symbols the change must touch: callers, tests, config,
   exports, docs. Use the `# map:` block or `keel map` to find them.
4. **Steps.** Three to seven, each small enough to commit on its own:
   ```
   1. <change> → verify: <command or test>
   2. <change> → verify: <...>
   ```
   Order them so the project builds and tests pass after every step.
5. **Split.** Mark steps that share no files as parallel. Give a sub-agent a
   step only when it is independent and its result is easy to check; give it
   the goal, the files and the check, not the whole conversation.
6. **Out of scope.** One line listing what you are deliberately not doing.

## Smells

- A step without a check: "refactor the module", "clean up". Add the check or
  drop the step.
- A plan longer than the change it describes.
- Sub-agents for work you could do in two tool calls.
