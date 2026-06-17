// Reads and parses the real memory markdown files from disk.
// Returns structured data for the dashboard. No mock data — pure filesystem.
import fs from 'node:fs';
import path from 'node:path';
import { PATHS } from './config.js';

const CATEGORY_LABELS = {
  user: 'Profile',
  feedback: 'Rules and guidelines',
  project: 'Projects',
  reference: 'Sources',
  pentest: 'Security (Pentest)',
  other: 'General',
};

function stripQuotes(v) {
  const t = (v || '').trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1);
  }
  return t;
}

// Minimal YAML frontmatter parser: top-level scalars + one nested block (metadata:).
function parseFrontmatter(raw) {
  const text = raw.replace(/\r\n/g, '\n');
  if (!text.startsWith('---')) return { data: {}, body: text };
  const end = text.indexOf('\n---', 3);
  if (end === -1) return { data: {}, body: text };
  const fm = text.slice(3, end).replace(/^\n/, '');
  const body = text.slice(end + 4).replace(/^\n+/, '');

  const data = {};
  let parent = null;
  for (const line of fm.split('\n')) {
    if (!line.trim()) continue;
    const m = line.match(/^(\s*)([\w-]+):\s?(.*)$/);
    if (!m) continue;
    const indent = m[1].length;
    const key = m[2];
    const val = m[3];
    if (indent === 0) {
      if (val === '') {
        parent = key;
        data[key] = {};
      } else {
        data[key] = stripQuotes(val);
        parent = null;
      }
    } else if (parent) {
      if (typeof data[parent] !== 'object') data[parent] = {};
      data[parent][key] = stripQuotes(val);
    }
  }
  return { data, body };
}

function inferType(data, fileName) {
  const t = data.type || (data.metadata && data.metadata.type);
  if (t) return t;
  const base = fileName.replace(/\.md$/, '');
  if (base.startsWith('user_')) return 'user';
  if (base.startsWith('feedback_')) return 'feedback';
  if (base.startsWith('project_')) return 'project';
  if (base.startsWith('reference_')) return 'reference';
  return 'other';
}

function extractWikilinks(body) {
  const out = [];
  const re = /\[\[([^\]]+)\]\]/g;
  let m;
  while ((m = re.exec(body))) out.push(m[1].trim());
  return [...new Set(out)];
}

// Find the first Windows path referenced in the body (for "open folder").
function extractPath(body) {
  const m = body.match(/[A-Za-z]:\\[^\s`"'<>|*?\n]+/);
  return m ? m[0].replace(/[).,]+$/, '') : null;
}

function normalizeKey(s) {
  return (s || '').toLowerCase().replace(/[\s_-]+/g, '');
}

function readDir(dir, { category = null } = {}) {
  let files = [];
  try {
    files = fs.readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'MEMORY.md' && f !== 'INDEX.md');
  } catch {
    return [];
  }
  const items = [];
  for (const file of files) {
    const full = path.join(dir, file);
    let raw, stat;
    try {
      raw = fs.readFileSync(full, 'utf8');
      stat = fs.statSync(full);
    } catch {
      continue;
    }
    const { data, body } = parseFrontmatter(raw);
    const fileBase = file.replace(/\.md$/, '');
    const type = category || inferType(data, file);
    const name = data.name || fileBase;
    items.push({
      id: fileBase,
      file,
      name,
      title: name,
      description: data.description || '',
      type,
      category: type,
      categoryLabel: CATEGORY_LABELS[type] || CATEGORY_LABELS.other,
      body,
      bodyLength: body.length,
      links: extractWikilinks(body),
      projectPath: extractPath(body),
      updatedAt: stat.mtime.toISOString(),
      keys: [normalizeKey(name), normalizeKey(fileBase)],
      locked: category === 'pentest',
    });
  }
  return items;
}

let cache = null;
let cacheTime = 0;
const TTL = 4000; // ms — light cache so file edits show up quickly

export function loadAll() {
  const now = Date.now();
  if (cache && now - cacheTime < TTL) return cache;

  const main = readDir(PATHS.memoryDir);
  const pentest = readDir(path.join(PATHS.memoryDir, 'pentest'), { category: 'pentest' });
  const all = [...main, ...pentest];

  // Resolve wikilinks to actual item ids for the relationship graph.
  const byKey = new Map();
  for (const it of all) for (const k of it.keys) byKey.set(k, it);
  for (const it of all) {
    it.related = it.links
      .map((l) => byKey.get(normalizeKey(l)))
      .filter(Boolean)
      .map((t) => ({ id: t.id, name: t.name, type: t.type }));
  }

  cache = { all, byKey };
  cacheTime = now;
  return cache;
}

export function getMemories() {
  const { all } = loadAll();
  // Everything that is NOT a project, grouped by category.
  return all.filter((it) => it.type !== 'project');
}

export function getProjects() {
  const { all } = loadAll();
  return all.filter((it) => it.type === 'project');
}

export function getById(id) {
  const { all } = loadAll();
  return all.find((it) => it.id === id) || null;
}

export function getStats() {
  const { all } = loadAll();
  const byCat = {};
  for (const it of all) byCat[it.type] = (byCat[it.type] || 0) + 1;
  return {
    total: all.length,
    projects: all.filter((i) => i.type === 'project').length,
    memories: all.filter((i) => i.type !== 'project').length,
    byCategory: byCat,
    categoryLabels: CATEGORY_LABELS,
  };
}

export function searchLocal(q) {
  const { all } = loadAll();
  const query = q.toLowerCase();
  const hits = [];
  for (const it of all) {
    const hay = (it.name + ' ' + it.description + ' ' + it.body).toLowerCase();
    const idx = hay.indexOf(query);
    if (idx !== -1) {
      hits.push({
        id: it.id,
        name: it.name,
        type: it.type,
        categoryLabel: it.categoryLabel,
        snippet: it.description || it.body.slice(0, 140),
        score: it.name.toLowerCase().includes(query) ? 2 : 1,
      });
    }
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, 12);
}

export { CATEGORY_LABELS };
