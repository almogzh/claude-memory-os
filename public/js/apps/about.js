// About app — friendly system overview + live counts. Technical details are opt-in.
import { api } from '../api.js';
import { el, clear } from '../util.js';
import { icon, iconEl } from '../icons.js';

export function render(container) {
  const view = el('div', { class: 'app-single' });
  container.appendChild(view);

  view.appendChild(el('div', { class: 'loading-row', style: 'padding:24px' },
    el('span', { class: 'spinner' }), el('span', { text: 'Loading…' })));

  api.stats().then((s) => {
    clear(view);
    const pc = s.pinecone || {};
    const connected = pc.ready;

    const about = el(
      'div',
      { class: 'about' },
      el('div', { class: 'about-logo', html: '<svg viewBox="0 0 64 64" width="60" height="60"><use href="#logo-mark"/></svg>' }),
      el('h1', { text: 'Claude Memory OS' }),
      el('div', { class: 'ver', text: 'A desktop for your Claude Code memory · version 1.1' }),
      el('p', { class: 'about-tag',
        text: 'One hub for your memories, works, and projects — built from your own data, on your machine.' }),

      // connection — human language
      el('div', { class: 'conn ' + (connected ? 'ok' : 'bad') },
        el('span', { class: 'conn-dot' }),
        el('span', { text: connected ? 'Everything connected and working' : 'No connection to works right now' })
      ),

      el('div', { class: 'stats' },
        stat('projects', '#5b8cff', '#8ab0ff', s.projects, 'Projects'),
        stat('memories', '#7c83ff', '#a6abff', s.memories, 'Memories'),
        stat('works', '#c084fc', '#e0a9ff', pc.totalRecords != null ? pc.totalRecords : '—', 'Works')
      )
    );

    // Optional technical block, hidden behind a toggle.
    const techWrap = el('div', { class: 'tech-wrap about-tech' });
    const techBody = el('div', { class: 'tech-body' },
      srcRow('Memories folder', s.paths?.memoryDir || ''),
      srcRow('Works store', pc.index || 'personal-memory'),
      srcRow('Connection status', connected ? 'Connected' : pc.enabled ? 'Not connected' : 'No key')
    );
    const toggle = el('button', { class: 'tech-toggle' },
      iconEl('chevronDown', { size: 15, stroke: 2 }), el('span', { text: 'Technical details' }));
    let open = false;
    toggle.addEventListener('click', () => {
      open = !open;
      techWrap.classList.toggle('open', open);
      toggle.querySelector('span').textContent = open ? 'Hide technical details' : 'Technical details';
    });
    techWrap.append(toggle, techBody);
    about.appendChild(techWrap);

    view.appendChild(about);
  }).catch((e) => {
    clear(view);
    view.appendChild(el('div', { class: 'empty' }, el('div', { class: 'big', html: icon('about', { size: 40, stroke: 1.5 }) }),
      el('h3', { text: 'Error loading data' }), el('p', { text: String(e.message || e) })));
  });

  function stat(iconName, c1, c2, n, l) {
    return el('div', { class: 'stat' },
      el('span', { class: 'stat-ic', style: `background:linear-gradient(150deg, ${c1}, ${c2})`, html: icon(iconName, { size: 20, stroke: 1.8 }) }),
      el('div', { class: 'n', text: String(n) }),
      el('div', { class: 'l', text: l }));
  }
  function srcRow(k, v) {
    return el('div', { class: 'src' }, el('span', { class: 'k', text: k }), el('span', { class: 'v', text: v }));
  }
}
