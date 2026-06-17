// Memories app — Finder-style: sidebar categories + list + reader.
import { ctx } from '../ctx.js';
import { api } from '../api.js';
import { el, clear, renderMarkdown, relAge } from '../util.js';
import { icon as svgIcon, iconEl } from '../icons.js';

const ORDER = ['user', 'feedback', 'reference', 'pentest', 'other'];
const ICON = { user: 'user', feedback: 'feedback', reference: 'reference', pentest: 'pentest', other: 'memories' };
const HUE = {
  user: ['#7c83ff', '#a6abff'],
  feedback: ['#f5a623', '#ffcb5e'],
  reference: ['#34d399', '#6ee7b7'],
  pentest: ['#fb6f6f', '#ff9b8a'],
  other: ['#9aa3b2', '#c7cdd6'],
};

export function render(container, payload) {
  let items = ctx.data.memories || [];
  let labels = ctx.data.labels || {};
  let activeCat = 'all';
  let activeId = null;
  let filter = '';

  const sidebar = el('div', { class: 'app-sidebar' });
  const list = el('div', { class: 'app-main', style: 'flex:0 0 320px;border-inline-start:1px solid var(--line)' });
  const reader = el('div', { class: 'app-main' });
  const root = el('div', { class: 'app' }, reader, list, sidebar); // RTL: sidebar visually on the right
  container.appendChild(root);

  function groups() {
    const map = {};
    for (const it of items) (map[it.type] ||= []).push(it);
    return map;
  }

  function buildSidebar() {
    clear(sidebar);
    const map = groups();
    sidebar.appendChild(el('div', { class: 'side-group', text: 'View' }));
    sidebar.appendChild(sideItem('all', 'projects', ['#9aa3b2', '#c7cdd6'], 'All', items.length));
    sidebar.appendChild(el('div', { class: 'side-group', text: 'Categories' }));
    for (const cat of ORDER) {
      if (!map[cat]) continue;
      sidebar.appendChild(sideItem(cat, ICON[cat] || 'memories', HUE[cat] || HUE.other, labels[cat] || cat, map[cat].length));
    }
  }

  function sideItem(cat, iconName, hue, label, count) {
    const item = el(
      'button',
      { class: 'side-item' + (cat === activeCat ? ' active' : '') },
      el('span', { class: 'side-ic', style: `background:linear-gradient(150deg, ${hue[0]}, ${hue[1]})`, html: svgIcon(iconName, { size: 15, stroke: 1.9 }) }),
      el('span', { class: 'side-label', text: label }),
      el('span', { class: 'badge', text: count })
    );
    item.addEventListener('click', () => {
      activeCat = cat;
      buildSidebar();
      buildList();
    });
    return item;
  }

  function visible() {
    let v = activeCat === 'all' ? items : items.filter((i) => i.type === activeCat);
    if (filter) {
      const f = filter.toLowerCase();
      v = v.filter((i) => (i.name + ' ' + i.description + ' ' + i.body).toLowerCase().includes(f));
    }
    return v.sort((a, b) => a.name.localeCompare(b.name, 'en'));
  }

  function buildList() {
    clear(list);
    const tb = el(
      'div',
      { class: 'toolbar', style: 'padding-top:14px' },
      el('div', { class: 'search-field' },
        el('span', { class: 'sf-ic', html: svgIcon('search', { size: 15, stroke: 1.9 }) }),
        el('input', { type: 'text', placeholder: 'Filter memories…', value: filter,
          oninput: (e) => { filter = e.target.value; renderRows(); } })
      )
    );
    list.appendChild(tb);
    const rowsWrap = el('div', { class: 'mem-list' });
    list.appendChild(rowsWrap);

    function renderRows() {
      clear(rowsWrap);
      const v = visible();
      if (!v.length) {
        rowsWrap.appendChild(el('div', { class: 'sp-hint', text: 'No memories in this category.' }));
        return;
      }
      for (const it of v) {
        const row = el(
          'div',
          { class: 'mem-row' + (it.id === activeId ? ' active' : '') },
          el('div', { class: 'row-top' },
            el('span', { class: 'type-tag t-' + it.type, text: labels[it.type] || it.type }),
            it.locked ? el('span', { class: 'lock-ic', title: 'Locked', html: svgIcon('lock', { size: 12, stroke: 1.9 }) }) : null,
            el('span', { class: 'row-title', text: cleanName(it.name) })
          ),
          el('div', { class: 'row-desc', text: it.description || it.body.slice(0, 120) })
        );
        row.addEventListener('click', () => {
          activeId = it.id;
          renderRows();
          showReader(it);
        });
        rowsWrap.appendChild(row);
      }
    }
    renderRows();
  }

  function cleanName(n) {
    return n.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }

  function showReader(it) {
    clear(reader);
    const view = el(
      'div',
      { class: 'reader' },
      el('h1', { class: 'r-title', text: cleanName(it.name) }),
      el('div', { class: 'r-meta' },
        el('span', { class: 'type-tag t-' + it.type, text: labels[it.type] || it.type }),
        el('span', { class: 'muted', text: 'Updated ' + relAge(it.updatedAt) })
      ),
      it.description ? el('p', { class: 'muted', style: 'font-size:13.5px;margin-bottom:6px', text: it.description }) : null,
      el('div', { class: 'md', html: renderMarkdown(it.body) })
    );

    if (it.related && it.related.length) {
      const rel = el('div', { class: 'related' }, el('h4', { text: 'Related' }));
      const chips = el('div', { class: 'related-chips' });
      it.related.forEach((r) =>
        chips.appendChild(el('div', { class: 'rel-chip', onclick: () => ctx.openItem(r.id, r.type) },
          iconEl('link', { size: 14, stroke: 1.9 }), ' ' + cleanName(r.name)))
      );
      rel.appendChild(chips);
      view.appendChild(rel);
    }

    view.querySelectorAll('.wikilink').forEach((n) =>
      n.addEventListener('click', () => {
        const hit = ctx.resolveLink(n.dataset.link);
        if (hit) ctx.openItem(hit.id, hit.type);
      })
    );
    reader.appendChild(view);
  }

  function emptyReader() {
    clear(reader);
    reader.appendChild(
      el('div', { class: 'empty' },
        el('div', { class: 'big', html: svgIcon('memories', { size: 42, stroke: 1.5 }) }),
        el('h3', { text: 'My memories' }),
        el('p', { text: 'Pick a memory from the list to read it — profile, rules, sources, and connections.' })
      )
    );
  }

  function start(pl) {
    buildSidebar();
    buildList();
    if (pl && pl.id) {
      const it = items.find((x) => x.id === pl.id);
      if (it) {
        activeId = it.id;
        activeCat = items.some((x) => x.type === it.type) ? activeCat : 'all';
        buildList();
        return showReader(it);
      }
    }
    emptyReader();
  }

  if (!items.length) {
    api.memories().then((res) => {
      items = res.items || [];
      labels = res.labels || {};
      ctx.data.memories = items;
      ctx.data.labels = labels;
      start(payload);
    });
  } else {
    start(payload);
  }

  return { setPayload: (pl) => start(pl) };
}
