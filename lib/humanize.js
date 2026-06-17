// Turns raw, technical memory items into human-friendly cards.
// Plain English, no file paths, no dev jargon, no stack tags.
// The raw body is kept intact for an optional "technical details" toggle.

// Optional curated meta for known projects (title, icon, color, friendly copy).
// Keyed by the memory file id (e.g. `project_taskflow`). Anything not listed here
// falls back to DEFAULT_META + the file's own frontmatter description.
// These match the bundled demo projects — replace them with your own, or just rely
// on the per-file frontmatter and delete this map entirely.
const PROJECT_META = {
  project_taskflow: {
    title: 'TaskFlow',
    icon: 'layers',
    c1: '#5b8cff',
    c2: '#8ab0ff',
    human: 'A task manager for small teams',
    long: 'A lightweight SaaS task manager — React front-end, Node API, Postgres. The main product.',
  },
  project_recipe_box: {
    title: 'Recipe Box',
    icon: 'book',
    c1: '#2bbf9b',
    c2: '#5fe0c0',
    human: 'An offline-first recipe app',
    long: 'A personal recipe PWA that works offline, with local full-text search running in a Web Worker.',
  },
  project_devblog: {
    title: 'DevBlog',
    icon: 'palette',
    c1: '#f5a623',
    c2: '#ff8a5c',
    human: 'A static developer blog',
    long: 'A personal blog built with Astro and MDX, syntax highlighting via Shiki, deployed on every push.',
  },
  project_pixel_quest: {
    title: 'Pixel Quest',
    icon: 'os',
    c1: '#c084fc',
    c2: '#e0a9ff',
    human: 'A small 2D indie game prototype',
    long: 'A top-down adventure prototype in Godot 4 — tile movement, an inventory, and a JSON-driven dialogue system.',
  },
};

const DEFAULT_META = { icon: 'projects', c1: '#5b8cff', c2: '#8ab0ff' };

// Strip Windows paths, code paths, and obvious dev directives from a string.
function deTechnify(s) {
  if (!s) return '';
  return s
    .replace(/[A-Za-z]:\\[^\s`"'<>|*?\n]+/g, '') // windows paths
    .replace(/`[^`]*`/g, '') // inline code
    .replace(/\bat [\w./-]+\//g, '') // "at door-measure/"
    .replace(/\bRead [^.]*\bbefore any work\b[^.]*\.?/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,—–-])\s*$/, '')
    .trim();
}

function cleanTitle(name) {
  return name
    .replace(/[_-]+/g, ' ')
    .replace(/^project\s+/i, '')
    .trim()
    .split(' ')
    .map((w) => (w.length <= 3 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
    .join(' ');
}

export function humanizeProject(item) {
  const meta = PROJECT_META[item.id] || DEFAULT_META;
  const title = meta.title || cleanTitle(item.name);
  const human = meta.human || deTechnify(item.description) || 'Project';
  const long = meta.long || deTechnify(item.description) || '';
  return {
    ...item,
    displayTitle: title,
    human, // short one-liner (plain English)
    humanLong: long, // a sentence or two
    iconKey: meta.icon,
    c1: meta.c1,
    c2: meta.c2,
    // raw `body` stays on the item for the optional technical toggle.
    hasTechnical: Boolean(item.body && item.body.trim().length),
  };
}

export function humanizeAll(items) {
  return items.map(humanizeProject);
}

export { PROJECT_META, cleanTitle, deTechnify };
