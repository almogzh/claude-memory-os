// Works app — timeline of the user's work sessions (stored in the vector index).
import { api } from '../api.js';
import { el, clear, shortDate } from '../util.js';
import { icon } from '../icons.js';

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

// Body without the leading "# Session — …" / "## Topic\n…" preamble.
function cleanBody(text) {
  if (!text) return '';
  let t = text.replace(/\r\n/g, '\n');
  t = t.replace(/^#\s*Session[^\n]*\n+/i, '');
  t = t.replace(/^##\s*Topic\s*\n+[^\n]*\n+/i, '');
  return t.trim();
}

function pickTitle(meta, id) {
  for (const k of ['topic', 'title', 'name', 'heading', 'subject']) if (meta[k]) return String(meta[k]);
  const t = pickText(meta);
  if (t) {
    const firstLine = t.split('\n').map((l) => l.replace(/^#+\s*/, '').trim()).find((l) => l && !/^session/i.test(l));
    if (firstLine) return firstLine.slice(0, 90);
  }
  return id;
}

function asTags(meta) {
  const raw = meta.tags;
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.slice(0, 6).map(String);
  return String(raw).split(/[,;|]/).map((t) => t.trim()).filter(Boolean).slice(0, 6);
}

export function render(container, payload) {
  const view = el('div', { class: 'app-single' });
  container.appendChild(view);

  function loading() {
    clear(view);
    view.appendChild(
      el('div', { class: 'app-header' }, el('h1', { text: 'My works' }),
        el('p', { text: 'Loading the timeline…' }))
    );
    view.appendChild(el('div', { class: 'loading-row' },
      el('span', { class: 'spinner' }), el('span', { text: 'One moment, gathering your works' })));
  }

  function emptyState(title, body) {
    clear(view);
    view.appendChild(el('div', { class: 'app-header' }, el('h1', { text: 'My works' })));
    view.appendChild(
      el('div', { class: 'empty' },
        el('div', { class: 'big', html: icon('works', { size: 42, stroke: 1.5 }) }),
        el('h3', { text: title }),
        el('p', { text: body })
      )
    );
  }

  function renderTimeline(sessions) {
    clear(view);
    view.appendChild(
      el('div', { class: 'app-header' },
        el('h1', { text: 'My works' }),
        el('p', { text: `${sessions.length} sessions — a timeline of what we've done` })
      )
    );

    const tl = el('div', { class: 'timeline' });
    sessions.forEach((s, i) => {
      const meta = s.metadata || {};
      const title = pickTitle(meta, s.id);
      const text = cleanBody(pickText(meta));
      const dateIso = meta.date || s.date;
      const dateStr = dateIso ? shortDate(dateIso) : s.id.replace(/^session-?/, '');
      const tags = asTags(meta);

      const textNode = el('div', { class: 'tl-text clamped', text: text || '(No summary for this session)' });
      const more = text && text.length > 280 ? el('button', { class: 'tl-more' }, 'Show more') : null;
      if (more) {
        more.addEventListener('click', () => {
          const open = textNode.classList.toggle('clamped');
          more.textContent = open ? 'Show more' : 'Show less';
        });
      }

      const tagsWrap = tags.length
        ? el('div', { class: 'tags', style: 'margin-top:10px' }, tags.map((t) => el('span', { class: 'mini-tag', text: t })))
        : null;

      const card = el(
        'div',
        { class: 'tl-item', id: 'ses-' + s.id, style: `animation-delay:${Math.min(i, 10) * 40}ms` },
        el('div', { class: 'tl-date', text: dateStr }),
        el('div', { class: 'tl-card' }, el('h3', { text: title }), textNode, more, tagsWrap)
      );
      tl.appendChild(card);
    });
    view.appendChild(tl);

    if (payload && payload.sessionId) {
      setTimeout(() => {
        const t = view.querySelector('#ses-' + CSS.escape(payload.sessionId));
        if (t) {
          t.scrollIntoView({ behavior: 'smooth', block: 'center' });
          const card = t.querySelector('.tl-card');
          card.classList.add('flash');
        }
      }, 90);
    }
  }

  function load() {
    loading();
    api.works().then((res) => {
      if (res.ok && res.sessions && res.sessions.length) {
        renderTimeline(res.sessions);
      } else if (res.ok) {
        emptyState('No works logged yet', 'At the end of each work session a short summary is saved here, and it will appear on the timeline.');
      } else {
        emptyState("Couldn't load your works right now", 'Try refreshing in a moment. If it keeps happening, you may be offline.');
      }
    }).catch(() => emptyState("Couldn't load your works right now", 'Try refreshing in a moment.'));
  }

  load();
  return { setPayload: () => load() };
}
