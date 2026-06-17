// News app — a curated feed of the best Claude Code skills, fresh releases,
// and serious creator / influencer content. Data lives in data/news.json
// (server-read), refreshed on demand via the `news-update` skill — just ask
// Claude in chat: "update the news".
import { api } from '../api.js';
import { el, clear, relAge } from '../util.js';
import { icon as svgIcon, iconEl } from '../icons.js';

// Fallback categories if the data file has none yet.
const DEFAULT_CATS = [
  { id: 'releases', label: 'Releases and news', iconName: 'sparkle', c1: '#f5a623', c2: '#ff8a5c' },
  { id: 'skills', label: 'Featured skills', iconName: 'memories', c1: '#7c83ff', c2: '#a6abff' },
  { id: 'influencers', label: 'Creators and influencers', iconName: 'user', c1: '#34d399', c2: '#6ee7b7' },
];

export function render(container, payload) {
  let cats = DEFAULT_CATS;
  let items = [];
  let lastUpdated = null;
  let activeCat = 'all';
  let filter = '';

  const main = el('div', { class: 'app-main news-main' });
  const sidebar = el('div', { class: 'app-sidebar' });
  const root = el('div', { class: 'app' }, main, sidebar); // RTL: sidebar visually on the right
  container.appendChild(root);

  const catById = (id) =>
    cats.find((c) => c.id === id) || { id, label: id, c1: '#9aa3b2', c2: '#c7cdd6', iconName: 'news' };

  function counts() {
    const m = {};
    for (const it of items) m[it.category] = (m[it.category] || 0) + 1;
    return m;
  }

  function buildSidebar() {
    clear(sidebar);
    const m = counts();
    sidebar.appendChild(el('div', { class: 'side-group', text: 'View' }));
    sidebar.appendChild(sideItem('all', 'news', ['#fb7185', '#fda4af'], 'All', items.length));
    sidebar.appendChild(el('div', { class: 'side-group', text: 'Categories' }));
    for (const c of cats) {
      sidebar.appendChild(sideItem(c.id, c.iconName || 'news', [c.c1, c.c2], c.label, m[c.id] || 0));
    }
    sidebar.appendChild(
      el('div', { class: 'news-tip' },
        el('div', { class: 'news-tip-h', text: 'To update this page' }),
        el('p', { text: 'Ask Claude in chat:' }),
        el('code', { text: 'update the news' })
      )
    );
  }

  function sideItem(id, iconName, hue, label, count) {
    const item = el(
      'button',
      { class: 'side-item' + (id === activeCat ? ' active' : '') },
      el('span', { class: 'side-ic', style: `background:linear-gradient(150deg, ${hue[0]}, ${hue[1]})`, html: svgIcon(iconName, { size: 15, stroke: 1.9 }) }),
      el('span', { class: 'side-label', text: label }),
      el('span', { class: 'badge', text: count })
    );
    item.addEventListener('click', () => { activeCat = id; buildSidebar(); buildList(); });
    return item;
  }

  function visible() {
    let v = activeCat === 'all' ? items : items.filter((i) => i.category === activeCat);
    if (filter) {
      const f = filter.toLowerCase();
      v = v.filter((i) =>
        ((i.title || '') + ' ' + (i.summary || '') + ' ' + (i.source || '') + ' ' + (i.tags || []).join(' '))
          .toLowerCase().includes(f));
    }
    // Newest first (ISO date strings sort lexicographically).
    return v.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  }

  function subline() {
    const n = visible().length;
    const upd = lastUpdated ? ' · updated ' + relAge(lastUpdated) : '';
    return `${n} items${upd}`;
  }

  function buildList() {
    clear(main);
    main.appendChild(
      el('div', { class: 'app-header' },
        el('h1', { text: 'Claude Code news' }),
        el('p', { text: subline() })
      )
    );
    main.appendChild(
      el('div', { class: 'toolbar' },
        el('div', { class: 'search-field' },
          el('span', { class: 'sf-ic', html: svgIcon('search', { size: 15, stroke: 1.9 }) }),
          el('input', {
            type: 'text', placeholder: 'Filter news…', value: filter,
            oninput: (e) => { filter = e.target.value; renderCards(); },
          })
        )
      )
    );
    const wrap = el('div', { class: 'news-cards' });
    main.appendChild(wrap);

    function renderCards() {
      clear(wrap);
      const v = visible();
      main.querySelector('.app-header p').textContent = subline();
      if (!v.length) { wrap.appendChild(emptyBlock()); return; }
      v.forEach((it, i) => wrap.appendChild(card(it, i)));
    }
    renderCards();
  }

  // "May 28, 2026" — the friendly "when it came out" label.
  function whenLabel(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d)) return iso;
    try {
      return new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    } catch {
      return iso;
    }
  }

  function card(it, i) {
    const c = catById(it.category);
    const foot = el('div', { class: 'news-foot' },
      it.source ? el('span', { class: 'news-source', text: it.source }) : null,
      it.url ? el('a', { class: 'news-link', href: it.url, target: '_blank', rel: 'noopener' },
        iconEl('link', { size: 13, stroke: 1.9 }), ' Details') : null
    );
    return el('div',
      { class: 'news-card', style: `--c1:${c.c1};--c2:${c.c2};animation-delay:${Math.min(i, 12) * 35}ms` },
      el('div', { class: 'news-card-top' },
        el('span', { class: 'news-cat', style: `background:linear-gradient(150deg, ${c.c1}, ${c.c2})`, text: c.label }),
        it.date ? el('span', { class: 'news-when' }, iconEl('clock', { size: 13, stroke: 1.9 }), ' ' + whenLabel(it.date)) : null
      ),
      el('h3', { class: 'news-title', text: it.title || '(untitled)' }),
      it.summary ? el('p', { class: 'news-summary', text: it.summary }) : null,
      foot
    );
  }

  function emptyBlock() {
    return el('div', { class: 'empty', style: 'min-height:220px' },
      el('div', { class: 'big', html: svgIcon('news', { size: 42, stroke: 1.5 }) }),
      el('h3', { text: 'No news items in this category yet' }),
      el('p', { text: 'Ask Claude to "update the news" and this page will fill up with skills, releases, and fresh content.' })
    );
  }

  function loading() {
    clear(main);
    main.appendChild(el('div', { class: 'app-header' },
      el('h1', { text: 'Claude Code news' }), el('p', { text: 'Loading…' })));
    main.appendChild(el('div', { class: 'loading-row' },
      el('span', { class: 'spinner' }), el('span', { text: 'Gathering the latest updates' })));
  }

  function start() {
    if (payload && payload.category) activeCat = payload.category;
    buildSidebar();
    buildList();
  }

  loading();
  api.news()
    .then((res) => {
      if (res && res.ok) {
        cats = res.categories && res.categories.length ? res.categories : DEFAULT_CATS;
        items = res.items || [];
        lastUpdated = res.lastUpdated || null;
      }
      start();
    })
    .catch(() => { cats = DEFAULT_CATS; items = []; start(); });

  return { setPayload: (pl) => { payload = pl; start(); } };
}
