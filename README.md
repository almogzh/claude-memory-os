# Claude Memory OS

> A local, **macOS-style desktop** for your [Claude Code](https://claude.com/claude-code)
> memory — your memories, projects, work sessions, and strategy, all in one place.

Claude Code can keep a file-based memory (`~/.claude/.../memory/*.md`) and a Pinecone
index of past session summaries. **Claude Memory OS** reads that data and presents it
as a friendly desktop you open in your browser: a launcher of live tiles, each opening
a full-screen app — Projects, Memories, Works (a timeline of past sessions), Strategy,
News, Skills (your installed Claude Code skills, with plain-language explanations),
Workflows (a prompt composer for the workflow-tactics skill), and a `Ctrl+K` Spotlight
search across all of it.

It ships with **demo data** so it runs out of the box, then points at your real data
with two environment variables.

- 🖥️ macOS-style shell — boot splash, top bar, live tiles, full-screen apps, dark mode
- 🧠 Reads your memory markdown files (profile, rules, projects, references)
- 🕘 Works timeline from your Pinecone session index (optional)
- 🧩 Skills app — browses your installed skills with a copy-the-trigger button
- 🧵 Workflows app — an honest prompt composer for `workflow-tactics` (never runs anything)
- 🔍 Spotlight search — local keyword + semantic (Pinecone) in one box
- 🔒 100% local, read-only, zero dependencies, key never reaches the browser

---

## Quick start

You need [Node.js](https://nodejs.org) 18 or newer. No `npm install` — there are **no
dependencies**.

**Windows:** double-click `start.bat`. It starts the local server and opens the app.

**Any platform:**
```bash
npm start
# then open http://localhost:4747
```

That's it. On first run it uses the bundled demo data in `demo/`, so you can click
around immediately.

---

## Use your own data

Point the app at your real Claude Code memory with environment variables — nothing is
copied or moved, it's read in place.

| Variable | What it points at | Default |
|---|---|---|
| `CLAUDE_OS_MEMORY_DIR` | Folder of your `*.md` memory files | bundled `demo/memory` |
| `CLAUDE_OS_STRATEGY` | Your `strategy.md` file | bundled `demo/strategy.md` |
| `CLAUDE_OS_SKILLS_DIR` | Folder of your installed skills (each with a `SKILL.md`) | bundled `demo/skills` |
| `CLAUDE_OS_PINECONE_ENV` | `.env` file holding your Pinecone key | `~/.claude/pinecone.env` |
| `CLAUDE_OS_PROJECT_ROOTS` | Extra folders the "open folder" button may reveal (path-delimited) | memory dir only |
| `CLAUDE_OS_PORT` | Port to listen on | `4747` |

Example (macOS/Linux):
```bash
CLAUDE_OS_MEMORY_DIR="$HOME/.claude/projects/<your-project>/memory" \
CLAUDE_OS_STRATEGY="$HOME/.claude/strategy.md" \
npm start
```

Example (Windows PowerShell):
```powershell
$env:CLAUDE_OS_MEMORY_DIR = "$HOME\.claude\projects\<your-project>\memory"
npm start
```

### Memory file format

Each memory is a markdown file with simple frontmatter. The `type` decides which
category it falls under (`user`, `feedback`, `project`, `reference`). Files named
`project_*.md` show up as project cards.

```markdown
---
name: project-taskflow
description: SaaS task manager — React + Node + Postgres.
metadata:
  type: project
---

TaskFlow is a lightweight task manager for small teams.
Link related notes with [[wikilinks]].
```

See the files in `demo/memory/` for working examples.

### Work sessions (Pinecone, optional)

The **Works** timeline reads session summaries from a Pinecone index (integrated
embeddings, e.g. `llama-text-embed-v2`). Provide a key in the file pointed to by
`CLAUDE_OS_PINECONE_ENV`:

```
PINECONE_API_KEY=your-key-here
PINECONE_INDEX=personal-memory
```

Vectors with ids like `session-YYYY-MM-DD-HHMM` and metadata `{ topic, tags, date,
chunk_text }` populate the timeline and feed semantic search. **Without a key**, the
app falls back to the demo timeline in `demo/works.json` — everything else still works.

---

## The apps

| App | Shows | Source |
|---|---|---|
| 🗂️ **Projects** | A card per project | `project_*.md` files |
| 🧠 **Memories** | Profile, rules, references, browsed Finder-style | the other memory files |
| 🕘 **Works** | A timeline of past work sessions | Pinecone index (or demo) |
| 📰 **News** | A categorized feed you control | `data/news.json` |
| 🔍 **Spotlight** | `Ctrl+K` search across everything | local + semantic |
| 🎯 **Strategy** | Your living strategy document | `strategy.md` |
| 💠 **About** | Live stats and connection status | computed |

---

## How it works

- **Local Node server** (`server.js`) with **zero dependencies** — no `npm install`.
- It reads your memory markdown from disk and talks to Pinecone **server-side only**.
- The **Pinecone key never reaches the browser** — it's read from your env file and
  stays in the server process.
- The front-end is pure vanilla HTML/CSS/JS with the **Rubik** font bundled locally.

```
claude-memory-os/
  server.js            local server
  start.bat            one-click launch (Windows)
  lib/
    config.js          paths + safe key loading
    memory-store.js    reads & parses memory files
    pinecone.js        Pinecone client (server-side only)
    humanize.js        turns raw notes into friendly project cards
  public/              the desktop UI (html/css/js, bundled fonts)
  data/news.json       News page content
  demo/                demo memory, strategy, and works (runs out of the box)
```

---

## Privacy & security

- Everything is local. The server binds to `127.0.0.1` only — never exposed to the network.
- The API is **read-only** over your memory files. No writes, no deletes.
- "Open folder" is restricted to a whitelist of paths (the memory dir, plus any you add
  via `CLAUDE_OS_PROJECT_ROOTS`).
- Secrets live outside the repo (`~/.claude/pinecone.env`) and are git-ignored.

---

## License

MIT — see [LICENSE](LICENSE). Use it, fork it, make it yours.
