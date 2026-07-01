// Central configuration & safe secret loading.
// The Pinecone API key is read here, server-side only, and NEVER sent to the browser.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HOME = os.homedir();
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'); // repo root
const DEMO = path.join(ROOT, 'demo');

// Data locations.
// By default the app runs on the bundled demo data so it works out of the box.
// To point it at YOUR real Claude Code memory, set the env vars below
// (see README → "Use your own data").
export const PATHS = {
  memoryDir:
    process.env.CLAUDE_OS_MEMORY_DIR ||
    path.join(DEMO, 'memory'),
  strategyFile:
    process.env.CLAUDE_OS_STRATEGY ||
    path.join(DEMO, 'strategy.md'),
  skillsDir:
    process.env.CLAUDE_OS_SKILLS_DIR ||
    path.join(DEMO, 'skills'),
  pineconeEnv:
    process.env.CLAUDE_OS_PINECONE_ENV ||
    path.join(HOME, '.claude', 'pinecone.env'),
  // Demo session timeline used when no Pinecone key is configured.
  demoWorks: path.join(DEMO, 'works.json'),
};

// Folders the app is allowed to reveal in the OS file explorer (whitelist for /api/open).
// Kept deliberately narrow. Set CLAUDE_OS_PROJECT_ROOTS (delimited list) to allow
// the "open folder" buttons to work against your real project directories.
export const PROJECT_ROOTS = [
  PATHS.memoryDir,
  ...(process.env.CLAUDE_OS_PROJECT_ROOTS
    ? process.env.CLAUDE_OS_PROJECT_ROOTS.split(path.delimiter).filter(Boolean)
    : []),
];

function stripQuotes(v) {
  const t = v.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1);
  }
  return t;
}

// Parse a simple KEY=VALUE .env file (supports `export KEY=...` and quotes).
function parseEnvFile(file) {
  const out = {};
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch {
    return out;
  }
  for (let line of raw.split(/\r?\n/)) {
    line = line.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('export ')) line = line.slice(7);
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const val = stripQuotes(line.slice(eq + 1));
    if (key) out[key] = val;
  }
  return out;
}

const env = parseEnvFile(PATHS.pineconeEnv);

export const PINECONE = {
  apiKey: env.PINECONE_API_KEY || process.env.PINECONE_API_KEY || '',
  index: env.PINECONE_INDEX || process.env.PINECONE_INDEX || 'personal-memory',
  environment: env.PINECONE_ENVIRONMENT || process.env.PINECONE_ENVIRONMENT || '',
  // Pinecone control/data plane API version header.
  apiVersion: '2025-01',
};

export const HAS_PINECONE = Boolean(PINECONE.apiKey);

export const PORT = Number(process.env.CLAUDE_OS_PORT || process.env.PORT || 4747);
