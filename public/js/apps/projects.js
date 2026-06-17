// Projects app — rich human-friendly cards from the real project memory files.
// Plain English, per-project icon + color. Technical detail is opt-in.
import { api } from '../api.js';
import { ctx } from '../ctx.js';
import { el, clear, renderMarkdown, relAge } from '../util.js';
import { icon, iconEl } from '../icons.js';

export function render(container, payload) {
  let projects = ctx.data.projects || [];

  const view = el('div', { class: 'app-single' });
  container.appendChild(view);

  function grid() {
    clear(view);
    view.appendChild(
      el('div', { class: 'app-header' },
        el('h1', { text: 'My projects' }),
        el('p', { text: `${projects.length} projects` })
      )
    );
    const g = el('div', { class: 'proj-grid' });
    projects.forEach((p, i) => {
      const card = el(
        'div',
        { class: 'proj-card', style: `--c1:${p.c1};--c2:${p.c2};animation-delay:${i * 55}ms` },
        el('div', { class: 'proj-ic', style: `background:linear-gradient(150deg, ${p.c1}, ${p.c2})`, html: icon(p.iconKey || 'projects', { size: 26, stroke: 1.8 }) }),
        el('div', { class: 'proj-body' },
          el('h3', { text: p.displayTitle || p.name }),
          el('p', { text: p.human || '' })
        ),
        el('div', { class: 'proj-go', html: icon('back', { size: 18, stroke: 2 }) })
      );
      card.addEventListener('click', () => detail(p));
      g.appendChild(card);
    });
    view.appendChild(g);
  }

  function detail(p) {
    clear(view);
    const reader = el('div', { class: 'reader proj-detail' });

    // Hero
    reader.appendChild(
      el('div', { class: 'proj-hero' },
        el('div', { class: 'proj-hero-ic', style: `background:linear-gradient(150deg, ${p.c1}, ${p.c2})`, html: icon(p.iconKey || 'projects', { size: 34, stroke: 1.7 }) }),
        el('div', {},
          el('h1', { class: 'r-title', text: p.displayTitle || p.name }),
          el('p', { class: 'proj-hero-sub', text: p.human || '' })
        )
      )
    );

    // Plain-English long description
    if (p.humanLong) {
      reader.appendChild(el('p', { class: 'proj-long', text: p.humanLong }));
    }

    // Actions
    const actions = el('div', { class: 'detail-actions' },
      el('button', { class: 'btn ghost', onclick: grid }, iconEl('back', { size: 16, stroke: 2 }), ' Back')
    );
    if (p.projectPath) {
      actions.appendChild(
        el('button', { class: 'btn', onclick: () => api.open(p.projectPath) }, iconEl('folder', { size: 16, stroke: 1.9 }), ' Open folder on this computer')
      );
    }
    reader.appendChild(actions);

    // Related (human titles)
    if (p.related && p.related.length) {
      const rel = el('div', { class: 'related' }, el('h4', { text: 'Related' }));
      const chips = el('div', { class: 'related-chips' });
      p.related.forEach((r) =>
        chips.appendChild(
          el('div', { class: 'rel-chip', onclick: () => ctx.openItem(r.id, r.type) }, iconEl('link', { size: 14, stroke: 1.9 }), ' ' + niceName(r.name))
        )
      );
      rel.appendChild(chips);
      reader.appendChild(rel);
    }

    // Optional technical details (raw memory body) — hidden behind a toggle.
    if (p.hasTechnical) {
      const wrap = el('div', { class: 'tech-wrap' });
      const body = el('div', { class: 'md tech-body', html: renderMarkdown(p.body) });
      const toggle = el('button', { class: 'tech-toggle' },
        iconEl('chevronDown', { size: 15, stroke: 2 }), el('span', { text: 'Technical details (for developers)' }));
      let open = false;
      toggle.addEventListener('click', () => {
        open = !open;
        wrap.classList.toggle('open', open);
        toggle.querySelector('span').textContent = open ? 'Hide technical details' : 'Technical details (for developers)';
      });
      wrap.append(toggle, body);
      reader.appendChild(wrap);
      wireWikilinks(body);
    }

    view.appendChild(reader);
  }

  function niceName(n) {
    return (n || '').replace(/[_-]+/g, ' ').replace(/^project\s+/i, '').replace(/\b\w/g, (c) => c.toUpperCase());
  }

  function wireWikilinks(root) {
    root.querySelectorAll('.wikilink').forEach((n) =>
      n.addEventListener('click', () => {
        const hit = ctx.resolveLink(n.dataset.link);
        if (hit) ctx.openItem(hit.id, hit.type);
      })
    );
  }

  const start = (pl) => {
    if (pl && pl.id) {
      const p = projects.find((x) => x.id === pl.id);
      if (p) return detail(p);
    }
    grid();
  };

  if (!projects.length) {
    api.projects().then((res) => {
      projects = res.items || [];
      ctx.data.projects = projects;
      start(payload);
    });
  } else {
    start(payload);
  }

  return { setPayload: (pl) => start(pl) };
}
