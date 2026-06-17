---
name: project-taskflow
description: SaaS task manager — React + Node + Postgres. The main product.
metadata:
  type: project
---

**TaskFlow** is a lightweight task manager for small teams. React front-end,
Node/Express API, Postgres via Prisma. Auth with JWT, deployed on a single VPS
behind Caddy.

Current focus: a calendar view and recurring tasks. Keep the API surface small and
the bundle under 200KB. Follows [[code-style]] and [[commit-messages]].
