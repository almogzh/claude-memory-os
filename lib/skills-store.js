// Skills store — reads the user's installed skills (~/.claude/skills) one level
// deep and extracts {id, name, description} from each SKILL.md frontmatter.
// Server-side only: never exposes fs paths or raw file content to the browser.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PATHS } from './config.js';

// Plain-Hebrew explanations + category mapping for installed skills, keyed by
// skill id. Lives in the project's data dir so it can be curated without code.
const PLAIN_FILE = path.join(
  path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'skills-plain.json');

// Load and parse the whole config file. Fail-soft: returns {} if missing/invalid.
function loadConfig() {
  try {
    return JSON.parse(fs.readFileSync(PLAIN_FILE, 'utf8')) || {};
  } catch {
    return {};
  }
}

// The ordered category definitions ({id, label, icon, c1, c2}) for the sidebar.
export function listCategories() {
  const cfg = loadConfig();
  return Array.isArray(cfg.categories) ? cfg.categories : [];
}

// Strip a single pair of surrounding single/double quotes (and nothing else).
function unquote(value) {
  if (value.length >= 2) {
    const first = value[0];
    const last = value[value.length - 1];
    if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
      return value.slice(1, -1);
    }
  }
  return value;
}

// Tiny frontmatter parser: take the text between the FIRST '---' line and the
// NEXT '---' line; split each line on the FIRST ':' only; value is kept VERBATIM
// (an internal ':' / '—' / quote is never truncated), then de-quoted once.
// Also expands YAML block scalars (`key: >` / `key: |`, with optional chomping
// `+`/`-`): the indented lines that follow are folded into the value, since ~45%
// of real SKILL.md files write their description as a block scalar.
function parseFrontmatter(raw) {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  let start = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim() === '---') { start = i; break; }
  }
  if (start === -1) return {};
  const out = {};
  let i = start + 1;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === '---') break;
    const colon = line.indexOf(':');
    if (colon === -1) { i++; continue; }
    const key = line.slice(0, colon).trim();
    const rawValue = line.slice(colon + 1).trim();
    if (!key) { i++; continue; }
    // Block scalar: a bare '>' or '|' (optionally chomped) → gather the indented
    // continuation lines (top-level keys sit at indent 0, so any indented or blank
    // line belongs to the block) and fold them into one display string.
    if (/^[|>][+-]?$/.test(rawValue)) {
      const block = [];
      i++;
      while (i < lines.length && lines[i].trim() !== '---') {
        if (lines[i].trim() === '') { block.push(''); i++; continue; }
        const indent = lines[i].length - lines[i].trimStart().length;
        if (indent === 0) break; // next top-level key
        block.push(lines[i].trim());
        i++;
      }
      out[key] = block.join(' ').replace(/\s+/g, ' ').trim();
      continue;
    }
    out[key] = unquote(rawValue);
    i++;
  }
  return out;
}

// A folder counts as a skill dir if it is a directory OR a symlink/junction that
// resolves (via stat, following the link) to a directory. Many skills are linked
// in from a shared skills store, so symlinks must be included — the path-resolve
// guard in readSkill() still rejects any that escape the skills dir.
function isSkillDir(entry) {
  try {
    if (entry.isDirectory()) return true;
    if (entry.isSymbolicLink()) {
      return fs.statSync(path.join(PATHS.skillsDir, entry.name)).isDirectory();
    }
    return false;
  } catch {
    return false;
  }
}

// Read one skill folder → {id, name, description}, or null if it should be skipped.
function readSkill(folder) {
  try {
    const skillMd = path.join(PATHS.skillsDir, folder, 'SKILL.md');
    // Defend against '..' escapes out of the skills dir.
    if (!path.resolve(skillMd).startsWith(path.resolve(PATHS.skillsDir))) return null;
    const raw = fs.readFileSync(skillMd, 'utf8');
    const fm = parseFrontmatter(raw);
    return { id: folder, name: fm.name || folder, description: fm.description || '' };
  } catch {
    return null;
  }
}

// List all skills, one directory level deep, sorted by name. Fail-soft: never throws.
export function listSkills() {
  let entries;
  try {
    entries = fs.readdirSync(PATHS.skillsDir, { withFileTypes: true });
  } catch {
    return [];
  }
  const cfg = loadConfig();
  const plain = cfg.explanations || {};
  const categoryOf = cfg.categoryOf || {};
  return entries
    .filter(isSkillDir)
    .map((e) => readSkill(e.name))
    .filter(Boolean)
    .map((s) => ({ ...s, plain: plain[s.id] || '', category: categoryOf[s.id] || 'other' }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
