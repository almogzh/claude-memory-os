// Spotlight — search overlay (Ctrl/Cmd+K) across memories, projects and works.
import { api } from './api.js';
import { ctx } from './ctx.js';
import { el, clear, shortDate } from './util.js';
import { icon } from './icons.js';

const ICON = { user: 'user', feedback: 'feedback', project: 'projects', reference: 'reference', pentest: 'pentest', session: 'works' };
const HUE = {
  user: ['#7c83ff', '#a6abff'],
  feedback: ['#f5a623', '#ffcb5e'],
  project: ['#5b8cff', '#8ab0ff'],
  reference: ['#34d399', '#6ee7b7'],
  pentest: ['#fb6f6f', '#ff9b8a'],
  session: ['#c084fc', '#e0a9ff'],
};

export function initSpotlight() {
  const overlay = document.getElementById('spotlight');
  const input = document.getElementById('spotlightInput');
  const results = document.getElementById('spotlightResults');
  let rows = [];
  let sel = -1;
  let timer = null;

  const open = () => {
    overlay.hidden = false;
    input.value = '';
    clear(results);
    showHint();
    setTimeout(() => input.focus(), 30);
  };
  const close = () => {
    overlay.hidden = true;
    rows = [];
    sel = -1;
  };
  const toggle = () => (overlay.hidden ? open() : close());

  document.addEventListener('os:spotlight', toggle);
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      toggle();
    } else if (e.key === 'Escape' && !overlay.hidden) {
      close();
    }
  });
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  input.addEventListener('input', () => {
    clearTimeout(timer);
    const q = input.value.trim();
    if (!q) {
      showHint();
      return;
    }
    timer = setTimeout(() => runSearch(q), 220);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      move(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      move(-1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (rows[sel]) rows[sel].action();
    }
  });

  function showHint() {
    clear(results);
    results.appendChild(
      el('div', { class: 'sp-hint' }, 'Smart search across memories, projects, and works. Type a word or a question…')
    );
  }

  function move(dir) {
    const nodes = [...results.querySelectorAll('.sp-row')];
    if (!nodes.length) return;
    if (sel >= 0) nodes[sel]?.classList.remove('sel');
    sel = (sel + dir + nodes.length) % nodes.length;
    nodes[sel].classList.add('sel');
    nodes[sel].scrollIntoView({ block: 'nearest' });
  }

  async function runSearch(q) {
    clear(results);
    results.appendChild(el('div', { class: 'sp-hint' }, 'Searching…'));
    let data;
    try {
      data = await api.search(q);
    } catch {
      clear(results);
      results.appendChild(el('div', { class: 'sp-hint' }, 'Search error.'));
      return;
    }
    rows = [];
    sel = -1;
    clear(results);

    const local = data.local || [];
    if (local.length) {
      results.appendChild(el('div', { class: 'sp-section' }, 'Memories and projects'));
      for (const it of local) {
        addRow({
          iconName: ICON[it.type] || 'memories',
          hue: HUE[it.type] || ['#9aa3b2', '#c7cdd6'],
          title: it.name,
          sub: it.snippet || it.categoryLabel,
          action: () => {
            close();
            ctx.openItem(it.id, it.type);
          },
        });
      }
    }

    const hits = (data.remote && data.remote.hits) || [];
    if (hits.length) {
      results.appendChild(el('div', { class: 'sp-section' }, 'Works'));
      for (const h of hits) {
        const f = h.fields || {};
        const title = f.topic || f.title || f.summary || f.text || h.id;
        addRow({
          iconName: 'works',
          hue: HUE.session,
          title: String(title).replace(/^#+\s*/, '').slice(0, 70),
          sub: (h.date ? shortDate(h.date) + ' · ' : '') + (f.text ? String(f.text).slice(0, 80) : ''),
          action: () => {
            close();
            ctx.openApp('works', { sessionId: h.id });
          },
        });
      }
    }

    if (!local.length && !hits.length) {
      results.appendChild(el('div', { class: 'sp-hint' }, 'No results found.'));
    }
  }

  function addRow({ iconName, hue, title, sub, action }) {
    const row = el(
      'div',
      { class: 'sp-row' },
      el('span', { class: 'sp-ic', style: `background:linear-gradient(150deg, ${hue[0]}, ${hue[1]})`, html: icon(iconName, { size: 16, stroke: 1.9 }) }),
      el('div', { class: 'sp-body' }, el('div', { class: 'sp-title', text: title }), el('div', { class: 'sp-sub', text: sub }))
    );
    row.addEventListener('click', action);
    row.action = action;
    results.appendChild(row);
    rows.push(row);
  }
}
