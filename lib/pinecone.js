// Pinecone client — runs server-side ONLY. The API key never reaches the browser.
// Talks to the integrated-embedding index `personal-memory` (llama-text-embed-v2).
import { PINECONE, HAS_PINECONE } from './config.js';

const CTRL = 'https://api.pinecone.io';

function headers(extra = {}) {
  return {
    'Api-Key': PINECONE.apiKey,
    'X-Pinecone-API-Version': PINECONE.apiVersion,
    ...extra,
  };
}

let state = {
  host: null,
  namespaceRaw: '', // for list/fetch query param ('' = default)
  namespacePath: '__default__', // for /records path segment
  ready: false,
  error: null,
  stats: null,
};

async function resolveHost() {
  const res = await fetch(`${CTRL}/indexes/${encodeURIComponent(PINECONE.index)}`, {
    headers: headers(),
  });
  if (!res.ok) throw new Error(`control-plane ${res.status}: ${await res.text()}`);
  const json = await res.json();
  if (!json.host) throw new Error('no host in index description');
  return json.host;
}

async function describeStats(host) {
  const res = await fetch(`https://${host}/describe_index_stats`, {
    method: 'POST',
    headers: headers({ 'Content-Type': 'application/json' }),
    body: '{}',
  });
  if (!res.ok) throw new Error(`stats ${res.status}: ${await res.text()}`);
  return res.json();
}

function chooseNamespace(stats) {
  const ns = stats.namespaces || {};
  let best = '';
  let bestCount = -1;
  for (const [name, info] of Object.entries(ns)) {
    const c = info.recordCount ?? info.vectorCount ?? 0;
    if (c > bestCount) {
      bestCount = c;
      best = name;
    }
  }
  return best;
}

export async function init() {
  if (!HAS_PINECONE) {
    state.error = 'no-api-key';
    return state;
  }
  try {
    const host = await resolveHost();
    const stats = await describeStats(host);
    const nsRaw = chooseNamespace(stats);
    state = {
      host,
      namespaceRaw: nsRaw,
      namespacePath: nsRaw === '' ? '__default__' : nsRaw,
      ready: true,
      error: null,
      stats,
    };
  } catch (e) {
    state.error = String(e.message || e);
    state.ready = false;
  }
  return state;
}

async function ensure() {
  if (!state.ready && !state.error) await init();
  return state.ready;
}

function dateFromSessionId(id) {
  // session-YYYY-MM-DD-HHMM
  const m = id.match(/(\d{4})-(\d{2})-(\d{2})(?:-(\d{2})(\d{2}))?/);
  if (!m) return null;
  const [, y, mo, d, h = '00', mi = '00'] = m;
  return `${y}-${mo}-${d}T${h}:${mi}:00`;
}

// List ALL ids for a /vectors/list query, following Pinecone's pagination token.
// `max` is a safety cap so we never loop unbounded.
async function listAllIds(baseUrl, { max = 1000 } = {}) {
  const ids = [];
  let token = null;
  for (let page = 0; page < 50 && ids.length < max; page++) {
    const url = baseUrl + (token ? `&paginationToken=${encodeURIComponent(token)}` : '');
    let lj;
    try {
      const res = await fetch(url, { headers: headers() });
      if (!res.ok) break;
      lj = await res.json();
    } catch {
      break;
    }
    for (const v of lj.vectors || []) ids.push(v.id);
    token = lj.pagination && lj.pagination.next;
    if (!token) break;
  }
  return ids;
}

// List session vector ids by prefix, then fetch their metadata.
export async function getSessions({ limit = 500 } = {}) {
  if (!(await ensure())) return { ok: false, error: state.error || 'not-ready', sessions: [] };
  const { host, namespaceRaw } = state;
  const nsq = namespaceRaw ? `&namespace=${encodeURIComponent(namespaceRaw)}` : '';

  // 1) list ids with prefix session- (paginated)
  let ids = await listAllIds(`https://${host}/vectors/list?prefix=session-&limit=100${nsq}`, { max: limit });

  // Fallback: if prefix list returns nothing, list everything (some setups don't honor prefix).
  if (ids.length === 0) {
    const all = await listAllIds(`https://${host}/vectors/list?limit=100${nsq}`, { max: limit });
    ids = all.filter((id) => id.startsWith('session'));
  }

  if (ids.length === 0) return { ok: true, sessions: [], namespace: namespaceRaw, note: 'empty' };

  // 2) fetch metadata in chunks of 100
  const sessions = [];
  for (let i = 0; i < ids.length; i += 100) {
    const chunk = ids.slice(i, i + 100);
    const q = chunk.map((id) => `ids=${encodeURIComponent(id)}`).join('&');
    try {
      const fres = await fetch(`https://${host}/vectors/fetch?${q}${nsq}`, { headers: headers() });
      if (!fres.ok) continue;
      const fj = await fres.json();
      const vecs = fj.vectors || {};
      for (const id of Object.keys(vecs)) {
        const meta = vecs[id].metadata || {};
        sessions.push({ id, date: dateFromSessionId(id), metadata: meta });
      }
    } catch {
      /* skip chunk */
    }
  }

  sessions.sort((a, b) => String(b.date || b.id).localeCompare(String(a.date || a.id)));
  return { ok: true, sessions, namespace: namespaceRaw };
}

// Semantic search over the integrated index (server-side embedding).
export async function search(query, topK = 10) {
  if (!(await ensure())) return { ok: false, error: state.error || 'not-ready', hits: [] };
  const { host, namespacePath } = state;
  try {
    const res = await fetch(
      `https://${host}/records/namespaces/${encodeURIComponent(namespacePath)}/search`,
      {
        method: 'POST',
        headers: headers({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ query: { inputs: { text: query }, top_k: topK }, fields: ['*'] }),
      }
    );
    if (!res.ok) return { ok: false, error: `search ${res.status}`, hits: [] };
    const json = await res.json();
    const hits = (json.result?.hits || []).map((h) => ({
      id: h._id,
      score: h._score,
      fields: h.fields || {},
      date: dateFromSessionId(h._id),
    }));
    return { ok: true, hits };
  } catch (e) {
    return { ok: false, error: String(e.message || e), hits: [] };
  }
}

export function status() {
  return {
    enabled: HAS_PINECONE,
    ready: state.ready,
    error: state.error,
    index: PINECONE.index,
    namespace: state.namespaceRaw,
    totalRecords:
      state.stats?.totalRecordCount ?? state.stats?.totalVectorCount ?? null,
  };
}
