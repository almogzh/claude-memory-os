---
name: commit-messages
description: Conventional commits, imperative mood, no fluff.
metadata:
  type: feedback
---

Use [Conventional Commits](https://www.conventionalcommits.org): `feat:`, `fix:`,
`refactor:`, `docs:`, `test:`, `chore:`. Subject line in the imperative mood
("add", not "added"), under ~70 characters.

**Why:** a clean history makes changelogs and `git log` skimmable.

**How to apply:** one logical change per commit. Put the *why* in the body, not the
subject. Relates to [[code-style]].
