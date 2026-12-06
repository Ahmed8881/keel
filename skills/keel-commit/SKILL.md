---
name: keel-commit
description: Ship work as small, reviewable commits with messages that explain why. One logical change per commit, tests passing at every step, no secrets or generated junk. Use for "commit this", "make commits", "split this into commits", or at the end of a task.
---

# Keel commit

## Steps

1. **Look first.** `git status` and `git diff`. Know every file you are about
   to commit.
2. **Split by intent.** One logical change per commit: a feature, its tests, a
   refactor, a doc update. If a commit message needs "and", it is two commits.
   Stage with explicit paths, not `git add -A` on a dirty tree.
3. **Keep it green.** Tests and linters pass at every commit, so `git bisect`
   works.
4. **Never commit** secrets, `.env` files, credentials, large binaries, build
   output or editor files. Check the staged diff for keys and tokens.
5. **Message:** Conventional Commits style.
   ```
   <type>: <what changed, imperative, under 72 chars>

   <why, if it is not obvious from the summary>
   ```
   Types: feat, fix, test, docs, refactor, perf, chore, ci, build.
6. **Respect the repo.** Follow its own commit conventions and trailers if it
   has them. Do not add co-author or attribution lines unless the project or
   the user asks for them. Never rewrite published history or skip hooks
   without being asked.
