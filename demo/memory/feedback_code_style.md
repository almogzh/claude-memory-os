---
name: code-style
description: Small files, early returns, explicit names — no clever one-liners.
metadata:
  type: feedback
---

Keep files small and focused (under ~400 lines). Prefer early returns over deep
nesting. Use explicit, descriptive names even when they are longer.

**Why:** future-me reads this code far more often than present-me writes it.

**How to apply:** when a function passes ~50 lines or 3 levels of nesting, split it.
Avoid dense one-liners that trade readability for brevity. Relates to [[about-me]].
