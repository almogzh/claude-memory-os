// Claude Memory OS — local zero-dependency Node server.
// Serves the macOS-style desktop and exposes read-only APIs over the
// memory files and Pinecone session index. The Pinecone key stays here.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { PORT, PATHS, PROJECT_ROOTS } from './lib/config.js';
import * as store from './lib/memory-store.js';
import * as pinecone from './lib/pinecone.js';
import * as skillsStore from './lib/skills-store.js';
import * as workflowsStore from './lib/workflows-store.js';
import { humanizeAll, humanizeProject } from './lib/humanize.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(__dirname, 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

function sendJSON(res, code, data) {
  const body = JSON.stringify(data);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => (data += c));
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        resolve({});
      }
    });
  });
}

// --- static file serving (path-traversal safe) ---
function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  const filePath = path.normalize(path.join(PUBLIC, rel));
  if (!filePath.startsWith(PUBLIC)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  fs.readFile(filePath, (err, buf) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not found');
    }
    const ext = path.extname(filePath).toLowerCase();
    // Fonts are immutable + heavy → cache hard. Everything else: revalidate so
    // local edits (HTML/CSS/JS) always show up on reload.
    const cache = ext === '.woff2' || ext === '.woff' || ext === '.ttf' ? 'max-age=604800' : 'no-cache';
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': cache,
    });
    res.end(buf);
  });
}

// --- API handlers ---
async function handleApi(req, res, pathname, query) {
  if (pathname === '/api/health') {
    return sendJSON(res, 200, { ok: true, time: new Date().toISOString() });
  }

  if (pathname === '/api/stats') {
    const stats = store.getStats();
    return sendJSON(res, 200, {
      ok: true,
      ...stats,
      pinecone: pinecone.status(),
      paths: { memoryDir: PATHS.memoryDir, index: pinecone.status().index },
    });
  }

  if (pathname === '/api/projects') {
    return sendJSON(res, 200, { ok: true, items: humanizeAll(store.getProjects()) });
  }

  if (pathname === '/api/memories') {
    return sendJSON(res, 200, {
      ok: true,
      items: store.getMemories(),
      labels: store.CATEGORY_LABELS,
    });
  }

  if (pathname === '/api/item') {
    const item = store.getById(query.id);
    if (!item) return sendJSON(res, 404, { ok: false, error: 'not found' });
    return sendJSON(res, 200, { ok: true, item: item.type === 'project' ? humanizeProject(item) : item });
  }

  if (pathname === '/api/works') {
    const status = pinecone.status();
    // With a Pinecone key, show the real session timeline. Without one, fall
    // back to the bundled demo timeline so the app is never empty.
    if (status.enabled) {
      const result = await pinecone.getSessions({ limit: 100 });
      if (result.ok && result.sessions.length) return sendJSON(res, 200, { ...result, status });
    }
    try {
      const raw = fs.readFileSync(PATHS.demoWorks, 'utf8');
      const sessions = JSON.parse(raw);
      return sendJSON(res, 200, { ok: true, sessions, demo: true, status });
    } catch {
      return sendJSON(res, 200, { ok: true, sessions: [], status });
    }
  }

  if (pathname === '/api/search') {
    const body = req.method === 'POST' ? await readBody(req) : query;
    const q = (body.q || '').trim();
    if (!q) return sendJSON(res, 200, { ok: true, local: [], remote: { ok: true, hits: [] } });
    const local = store.searchLocal(q);
    const remote = await pinecone.search(q, 8);
    return sendJSON(res, 200, { ok: true, local, remote });
  }

  if (pathname === '/api/strategy') {
    try {
      const raw = fs.readFileSync(PATHS.strategyFile, 'utf8');
      return sendJSON(res, 200, { ok: true, exists: true, body: raw, path: PATHS.strategyFile });
    } catch {
      return sendJSON(res, 200, { ok: true, exists: false, path: PATHS.strategyFile });
    }
  }

  if (pathname === '/api/news') {
    try {
      const raw = fs.readFileSync(path.join(__dirname, 'data', 'news.json'), 'utf8');
      return sendJSON(res, 200, { ok: true, ...JSON.parse(raw) });
    } catch {
      return sendJSON(res, 200, { ok: true, version: 1, lastUpdated: null, categories: [], sources: [], items: [] });
    }
  }

  if (pathname === '/api/skills') {
    return sendJSON(res, 200, {
      ok: true,
      categories: skillsStore.listCategories(),
      items: skillsStore.listSkills(),
    });
  }

  if (pathname === '/api/workflows') {
    const items = await workflowsStore.getWorkflowRuns({ limit: 200 });
    return sendJSON(res, 200, { ok: true, items, status: pinecone.status() });
  }

  if (pathname === '/api/open' && req.method === 'POST') {
    const body = await readBody(req);
    const target = body.path || '';
    const normalized = path.normalize(target);
    const allowed = PROJECT_ROOTS.some((root) => normalized.startsWith(root));
    if (!allowed || !fs.existsSync(normalized)) {
      return sendJSON(res, 400, { ok: false, error: 'path not allowed or missing' });
    }
    // Reveal in Windows Explorer. Errors are non-fatal.
    exec(`explorer.exe "${normalized}"`, () => {});
    return sendJSON(res, 200, { ok: true });
  }

  return sendJSON(res, 404, { ok: false, error: 'unknown endpoint' });
}

const server = http.createServer(async (req, res) => {
  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname;
  try {
    if (pathname.startsWith('/api/')) {
      await handleApi(req, res, pathname, parsed.query);
    } else {
      serveStatic(req, res, pathname);
    }
  } catch (e) {
    sendJSON(res, 500, { ok: false, error: String(e.message || e) });
  }
});

server.listen(PORT, '127.0.0.1', async () => {
  const ps = pinecone.status();
  console.log('\n  Claude Memory OS  ▸  http://localhost:' + PORT);
  console.log('  memory dir   ▸  ' + PATHS.memoryDir);
  console.log('  pinecone     ▸  ' + (ps.enabled ? 'key loaded, index ' + ps.index : 'no key found'));
  // Warm up Pinecone in the background so the first request is fast.
  pinecone.init().then((s) => {
    if (s.ready) console.log('  pinecone     ▸  connected (namespace "' + s.namespaceRaw + '")');
    else console.log('  pinecone     ▸  not connected: ' + s.error);
  });
});
