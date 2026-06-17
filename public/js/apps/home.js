// Home / Overview — the welcome dashboard. Greeting, stat tiles, activity chart, recents.
import { api } from '../api.js';
import { ctx } from '../ctx.js';
import { el, clear, shortDate, formatDate } from '../util.js';
import { icon } from '../icons.js';

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Good night';
}

// Build a small SVG bar chart from sessions grouped by day.
function activityChart(sessions) {
  const byDay = new Map();
  for (const s of sessions) {
    const d = (s.date || '').slice(0, 10);
    if (d) byDay.set(d, (byDay.get(d) || 0) + 1);
  }
  const days = [...byDay.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-12);
  if (!days.length) return el('div', { class: 'sp-hint', text: 'No activity data yet.' });

  const max = Math.max(...days.map((d) => d[1]));
  const W = 100,
    H = 46,
    n = days.length,
    gap = 2.5;
  const bw = (W - gap * (n - 1)) / n;

  let bars = '';
  let labels = '';
  days.forEach(([date, count], i) => {
    const bh = Math.max(4, (count / max) * (H - 6));
    const x = i * (bw + gap);
    const y = H - bh;
    bars += `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${bw.toFixed(2)}" height="${bh.toFixed(2)}" rx="1.6" fill="url(#actgrad)"><title>${shortDate(date)} · ${count}</title></rect>`;
    if (i === 0 || i === n - 1) {
      const lx = x + bw / 2;
      labels += `<text x="${lx.toFixed(2)}" y="${(H + 7).toFixed(2)}" font-size="3.6" fill="var(--text-3)" text-anchor="middle">${date.slice(5).replace('-', '/')}</text>`;
    }
  });

  const svg = `<svg viewBox="0 0 ${W} ${H + 9}" preserveAspectRatio="none" class="act-svg">
    <defs><linearGradient id="actgrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="var(--accent-2)"/><stop offset="1" stop-color="var(--accent)"/>
    </linearGradient></defs>${bars}${labels}</svg>`;
  return el('div', { class: 'act-wrap', html: svg });
}

export function render(container) {
  const view = el('div', { class: 'app-single home' });
  container.appendChild(view);
  view.appendChild(el('div', { class: 'sp-hint', style: 'padding:28px', text: 'Loading…' }));

  Promise.all([
    ctx.data.stats ? Promise.resolve(ctx.data.stats) : api.stats(),
    ctx.data.projects?.length ? Promise.resolve({ items: ctx.data.projects }) : api.projects(),
    api.works(),
  ])
    .then(([stats, proj, worksRes]) => {
      clear(view);
      const projects = proj.items || [];
      const sessions = (worksRes.ok && worksRes.sessions) || [];
      const pc = stats.pinecone || {};

      // Header
      const header = el(
        'div',
        { class: 'home-hero' },
        el('div', { class: 'home-greet' },
          el('h1', {}, greeting() + ', ', el('span', { class: 'accent-text', text: 'there' })),
          el('p', { class: 'home-date', text: formatDate(new Date()) })
        ),
        el('div', { class: 'home-mark', html: icon('sparkle', { size: 26, stroke: 1.6 }) })
      );
      view.appendChild(header);

      // Stat tiles
      const worksCount = pc.totalRecords != null ? pc.totalRecords : sessions.length;
      const tiles = el(
        'div',
        { class: 'home-tiles' },
        statTile('projects', '#5b8cff', '#8ab0ff', projects.length, 'Projects', 'projects'),
        statTile('memories', '#7c83ff', '#a6abff', stats.memories, 'Memories', 'memories'),
        statTile('works', '#c084fc', '#e0a9ff', worksCount, 'Works', 'works'),
        statTile('clock', '#f5a623', '#ff8a5c', sessions.length, 'Active sessions', 'works')
      );
      view.appendChild(tiles);

      // Activity + recent works
      const grid = el('div', { class: 'home-grid' });

      const actCard = el(
        'div',
        { class: 'home-card' },
        el('div', { class: 'home-card-head' },
          el('h3', { text: 'Recent activity' }),
          el('span', { class: 'home-card-sub', text: 'Sessions over time' })
        ),
        activityChart(sessions)
      );
      grid.appendChild(actCard);

      const recent = sessions.slice(0, 4);
      const recentCard = el('div', { class: 'home-card' },
        el('div', { class: 'home-card-head' },
          el('h3', { text: 'Recent works' }),
          el('button', { class: 'home-link', onclick: () => ctx.openApp('works') }, 'View all')
        )
      );
      const list = el('div', { class: 'recent-list' });
      if (!recent.length) {
        list.appendChild(el('div', { class: 'sp-hint', text: 'No works yet.' }));
      }
      for (const s of recent) {
        const m = s.metadata || {};
        const title = m.topic || (m.chunk_text || '').split('\n').find((l) => l.replace(/^#+\s*/, '').trim()) || s.id;
        const row = el('button', { class: 'recent-row', onclick: () => ctx.openApp('works', { sessionId: s.id }) },
          el('span', { class: 'recent-dot' }),
          el('div', { class: 'recent-body' },
            el('div', { class: 'recent-title', text: String(title).replace(/^#+\s*/, '').slice(0, 64) }),
            el('div', { class: 'recent-date', text: shortDate(m.date || s.date) })
          )
        );
        list.appendChild(row);
      }
      recentCard.appendChild(list);
      grid.appendChild(recentCard);
      view.appendChild(grid);

      // Recent projects strip
      const projCard = el('div', { class: 'home-card wide' },
        el('div', { class: 'home-card-head' },
          el('h3', { text: 'My projects' }),
          el('button', { class: 'home-link', onclick: () => ctx.openApp('projects') }, 'View all')
        )
      );
      const strip = el('div', { class: 'proj-strip' });
      for (const p of projects.slice(0, 7)) {
        const chip = el('button', { class: 'proj-chip', onclick: () => ctx.openApp('projects', { id: p.id }) },
          el('span', { class: 'proj-chip-ic', style: `background:linear-gradient(150deg, ${p.c1}, ${p.c2})`, html: icon(p.iconKey || 'projects', { size: 19, stroke: 1.9 }) }),
          el('span', { class: 'proj-chip-name', text: p.displayTitle || p.name })
        );
        strip.appendChild(chip);
      }
      projCard.appendChild(strip);
      view.appendChild(projCard);
    })
    .catch((e) => {
      clear(view);
      view.appendChild(el('div', { class: 'empty' }, el('div', { class: 'big', html: icon('about', { size: 40 }) }),
        el('h3', { text: 'Error loading' }), el('p', { text: String(e.message || e) })));
    });

  function statTile(iconName, c1, c2, value, label, appId) {
    const tile = el('button', { class: 'stat-tile', onclick: () => ctx.openApp(appId) },
      el('span', { class: 'stat-ic', style: `background:linear-gradient(150deg, ${c1}, ${c2})`, html: icon(iconName, { size: 22, stroke: 1.8 }) }),
      el('div', { class: 'stat-meta' },
        el('div', { class: 'stat-num', text: String(value ?? '—') }),
        el('div', { class: 'stat-label', text: label })
      )
    );
    return tile;
  }
}
