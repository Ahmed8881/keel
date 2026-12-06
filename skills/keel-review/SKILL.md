---
name: keel-review
description: Review a change the way a senior teammate would - is it correct, safe, readable by a human, tested where it matters, and no bigger than it needs to be. Each finding in plain English with a concrete fix. Use for "review this", "check my PR", "is this readable", "is this over-engineered", or before committing.
---

# Keel review

Read the diff and the code it connects to (callers, tests, config), not the
diff alone.

## Check, in this order

1. **Correct.** Wrong results, missed edge cases (empty, null, zero, last item,
   time zones, rounding), callers that expect something else.
2. **Safe.** Unvalidated input at a trust boundary, injection, secrets in code,
   swallowed errors that lose data, weak randomness for security.
3. **Readable.** Could a new teammate follow it in one pass? Names that say
   what a thing is, functions that do one job, no clever one-liners that need
   decoding, comments that explain *why* and not *what*.
4. **Tested.** Risky logic with no test that would fail if it broke.
5. **Lean.** Code that should not exist: dead branches, unused options,
   one-implementation interfaces, a dependency doing what three lines could.

## Output

One line per finding, most severe first:

```
<file>:<line> [bug|risk|readability|test|lean] <what is wrong> → <the fix>
```

Then one line: overall verdict (ship / fix first) and what you did not check.
Skip style nits that a formatter would catch. If nothing is wrong, say so.
