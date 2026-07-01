// Skills app — a searchable list of your installed Claude Code skills
// (read server-side from the skills dir). Each card reveals the full
// description and a one-click "copy the trigger" button. Data: /api/skills.
import { api } from '../api.js';
import { el, clear } from '../util.js';
import { icon as svgIcon, iconEl } from '../icons.js';

// Copy text to the clipboard. Prefers the async Clipboard API; falls back to a
// hidden <textarea> + execCommand('copy') when it's unavailable or throws.
// Resolves true on success, false on failure — never throws.
async function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }
  try {
    const ta = el('textarea', {
      value: text,
      style: 'position:fixed;top:-9999px;left:-9999px;opacity:0',
      'aria-hidden': 'true',
    });
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function render(container, payload) {
  let skills = [];
  let cats = [];
  let activeCat = 'all';
  let filter = '';
  let selectedId = null;

  const main = el('div', { class: 'app-main' });
  const sidebar = el('div', { class: 'app-sidebar' });
  const root = el('div', { class: 'app' }, main, sidebar);
  container.appendChild(root);

  const catById = (id) => cats.find((c) => c.id === id) || null;

  // Per-category skill counts, computed over the full installed set.
  function counts() {
    const m = {};
    for (const s of skills) m[s.category] = (m[s.category] || 0) + 1;
    return m;
  }

  function visible() {
    let v = activeCat === 'all' ? skills.slice() : skills.filter((s) => s.category === activeCat);
    if (filter) {
      const f = filter.toLowerCase();
      v = v.filter((s) =>
        ((s.name || '') + ' ' + (s.plain || '') + ' ' + (s.description || '')).toLowerCase().includes(f));
    }
    return v;
  }

  function buildSidebar() {
    clear(sidebar);
    const m = counts();
    sidebar.appendChild(el('div', { class: 'side-group', text: 'View' }));
    sidebar.appendChild(sideItem('all', 'skills', ['#7c83ff', '#a6abff'], 'All', skills.length));
    if (cats.length) {
      sidebar.appendChild(el('div', { class: 'side-group', text: 'Categories' }));
      for (const c of cats) {
        sidebar.appendChild(sideItem(c.id, c.icon || 'skills', [c.c1, c.c2], c.label, m[c.id] || 0));
      }
    }
    sidebar.appendChild(
      el('div', { class: 'news-tip' },
        el('div', { class: 'news-tip-h', text: 'Your skills' }),
        el('p', { text: 'Pick a category to filter. Each skill shows a plain-language explanation of what it actually does. Click a skill to reveal the full technical description and a button to copy its trigger.' })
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
    item.addEventListener('click', () => { activeCat = id; selectedId = null; buildSidebar(); buildList(); });
    return item;
  }

  function subline() {
    const c = catById(activeCat);
    const scope = c ? ` · ${c.label}` : '';
    return `${visible().length} of ${skills.length} skills${scope}`;
  }

  function buildList() {
    clear(main);
    main.appendChild(
      el('div', { class: 'app-header' },
        el('h1', { text: 'Skills' }),
        el('p', { text: subline() })
      )
    );
    main.appendChild(
      el('div', { class: 'toolbar' },
        el('div', { class: 'search-field' },
          el('span', { class: 'sf-ic', html: svgIcon('search', { size: 15, stroke: 1.9 }) }),
          el('input', {
            type: 'text', placeholder: 'Filter skills…', value: filter,
            oninput: (e) => { filter = e.target.value; renderCards(); },
          })
        )
      )
    );
    const wrap = el('div', { class: 'skills-cards' });
    main.appendChild(wrap);

    function renderCards() {
      clear(wrap);
      const v = visible();
      main.querySelector('.app-header p').textContent = subline();
      if (!v.length) { wrap.appendChild(emptyBlock()); return; }
      v.forEach((s, i) => wrap.appendChild(card(s, i)));
    }
    renderCards();
  }

  function card(s, i) {
    const open = s.id === selectedId;
    // Lead with the plain, non-coder explanation; fall back to the raw
    // frontmatter description when no plain text exists for this skill.
    const plain = s.plain || '';
    const tech = s.description || '';
    const primaryText = plain || tech || '(no description for this skill)';
    const desc = el('p', {
      class: 'skills-desc' + (open ? '' : ' skills-clamped'),
      text: primaryText,
    });
    // When open and we showed the plain text above, also reveal the original
    // technical description under a label (skip if it would just repeat).
    const techBlock = open && plain && tech
      ? el('div', { class: 'skills-tech' },
          el('span', { class: 'skills-tech-label' }, ' Full technical description'),
          el('p', { class: 'skills-tech-text', text: tech }))
      : null;
    const c = catById(s.category);
    const node = el('div',
      { class: 'skills-card' + (open ? ' skills-open' : ''), style: `animation-delay:${Math.min(i, 12) * 35}ms` },
      el('div', { class: 'skills-card-top' },
        el('span', { class: 'skills-ic', html: svgIcon('skills', { size: 16, stroke: 1.9 }) }),
        el('h3', { class: 'skills-name', text: s.name || s.id }),
        c ? el('span', { class: 'skills-cat', style: `background:linear-gradient(150deg, ${c.c1}, ${c.c2})`, text: c.label }) : null
      ),
      desc,
      techBlock,
      open ? copyRow(s) : null
    );
    node.addEventListener('click', (e) => {
      if (e.target.closest('.skills-copy')) return; // copy handles its own click
      selectedId = open ? null : s.id;
      buildList();
    });
    return node;
  }

  function copyRow(s) {
    const trigger = `/${s.id}`;
    const btn = el('button', { class: 'skills-copy' },
      iconEl('link', { size: 13, stroke: 1.9 }),
      el('span', { class: 'skills-copy-label', text: 'Copy /' + s.id })
    );
    btn.addEventListener('click', async () => {
      const ok = await copyText(trigger);
      const label = btn.querySelector('.skills-copy-label');
      if (ok) {
        btn.classList.add('skills-copied');
        label.textContent = 'Copied';
        setTimeout(() => { btn.classList.remove('skills-copied'); label.textContent = 'Copy /' + s.id; }, 1400);
      } else {
        label.textContent = 'Copy failed';
        setTimeout(() => { label.textContent = 'Copy /' + s.id; }, 1400);
      }
    });
    return el('div', { class: 'skills-foot' }, btn,
      el('code', { class: 'skills-trigger', text: trigger }));
  }

  function emptyBlock() {
    const msg = filter
      ? 'Try a different search term — no skill matched.'
      : 'No skills were found in your skills directory. Point CLAUDE_OS_SKILLS_DIR at ~/.claude/skills to see your own.';
    return el('div', { class: 'empty', style: 'min-height:220px' },
      el('div', { class: 'big', html: svgIcon('skills', { size: 42, stroke: 1.5 }) }),
      el('h3', { text: filter ? 'No matching skills' : 'No skills yet' }),
      el('p', { text: msg })
    );
  }

  function loading() {
    clear(main);
    main.appendChild(el('div', { class: 'app-header' },
      el('h1', { text: 'Skills' }), el('p', { text: 'Loading…' })));
    main.appendChild(el('div', { class: 'loading-row' },
      el('span', { class: 'spinner' }), el('span', { text: 'Gathering installed skills' })));
  }

  function errorBlock() {
    clear(main);
    main.appendChild(el('div', { class: 'app-header' }, el('h1', { text: 'Skills' })));
    main.appendChild(
      el('div', { class: 'empty' },
        el('div', { class: 'big', html: svgIcon('skills', { size: 42, stroke: 1.5 }) }),
        el('h3', { text: "Couldn't load skills right now" }),
        el('p', { text: 'Try refreshing in a moment. If it persists, the skills directory may not be readable.' })
      )
    );
  }

  function load() {
    filter = '';
    selectedId = null;
    activeCat = (payload && payload.category) || 'all';
    loading();
    api.skills()
      .then((res) => {
        if (res && res.ok) {
          skills = res.items || [];
          cats = res.categories || [];
          buildSidebar();
          buildList();
        } else {
          errorBlock();
        }
      })
      .catch(() => errorBlock());
  }

  load();
  return { setPayload: () => load() };
}
