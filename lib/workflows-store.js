// Workflows store — surfaces past sessions tagged 'workflow-tactics' from the
// vector index as lean, browser-safe records. Networking lives in pinecone.js;
// the helpers below mirror the browser works.js logic, server-side.
import * as pinecone from './pinecone.js';

const WORKFLOW_TAG = 'workflow-tactics';

// Pick the best human-readable text from a session's metadata, whatever the schema.
function pickText(meta) {
  const keys = ['chunk_text', 'text', 'summary', 'content', 'body', 'description', 'notes'];
  for (const k of keys) if (meta[k]) return String(meta[k]);
  let best = '';
  for (const v of Object.values(meta)) {
    if (typeof v === 'string' && v.length > best.length) best = v;
  }
  return best;
}

function pickTitle(meta, id) {
  for (const k of ['topic', 'title', 'name', 'heading', 'subject']) if (meta[k]) return String(meta[k]);
  const t = pickText(meta);
  if (t) {
    const firstLine = t
      .split('\n')
      .map((l) => l.replace(/^#+\s*/, '').trim())
      .find((l) => l && !/^session/i.test(l));
    if (firstLine) return firstLine.slice(0, 90);
  }
  return id;
}

// Normalize tags from array OR delimited string into a trimmed string array.
function asTags(meta) {
  const raw = meta.tags;
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.slice(0, 6).map(String);
  return String(raw)
    .split(/[,;|]/)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 6);
}

function hasWorkflowTag(meta) {
  return asTags(meta).some((t) => t.toLowerCase() === WORKFLOW_TAG);
}

// Return sessions tagged 'workflow-tactics' as { id, date, title, summary, tags }.
// Fail-soft: returns [] when Pinecone is unavailable or has no matching sessions.
export async function getWorkflowRuns({ limit = 200 } = {}) {
  const r = await pinecone.getSessions({ limit });
  if (!r || !r.ok || !Array.isArray(r.sessions) || r.sessions.length === 0) return [];
  return r.sessions
    .slice()
    .filter((s) => hasWorkflowTag(s.metadata || {}))
    .map((s) => {
      const meta = s.metadata || {};
      return {
        id: s.id,
        date: s.date,
        title: pickTitle(meta, s.id),
        summary: pickText(meta),
        tags: asTags(meta),
      };
    });
}
