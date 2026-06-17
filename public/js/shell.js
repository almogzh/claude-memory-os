// Console shell — a launcher of big live tiles; each app opens full-screen.
// Replaces the old desktop metaphor (windows / dock / menubar).
import { APPS } from './apps/index.js';
import { api } from './api.js';
import { ctx } from './ctx.js';
import { el, clear, formatDate, formatTime, relAge } from './util.js';
import { icon } from './icons.js';

const views = new Map(); // appId -> { app, el, body, ctrl, titleEl }
let currentView = null;
const statusEls = new Map(); // appId -> status span on its tile

export function appById(id) {
  return APPS.find((a) => a.id === id);
}

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Good night';
}

// Pick readable text color (warm ink vs white) for a solid tile color.
function tileInk(hex) {
  const n = hex.replace('#', '');
  const r = parseInt(n.slice(0, 2), 16);
  const g = parseInt(n.slice(2, 4), 16);
  const b = parseInt(n.slice(4, 6), 16);
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  return lum > 150 ? 'dark' : 'light';
}

export function initShell() {
  initTopbar();
  initHome();
  buildTiles();
  loadStatuses();

  document.addEventListener('os:openapp', (e) => openApp(e.detail.appId));
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const spot = document.getElementById('spotlight');
    if (spot && !spot.hidden) return; // spotlight handles its own Escape
    if (currentView) goHome();
  });
}

function initTopbar() {
  const clock = document.getElementById('clock');
  const themeBtn = document.getElementById('themeToggle');
  const spotBtn = document.getElementById('spotlightBtn');

  spotBtn.innerHTML = icon('search', { size: 16, stroke: 2 });

  const tick = () => {
    clock.textContent = formatTime(new Date());
  };
  tick();
  setInterval(tick, 15000);

  const saved = localStorage.getItem('os-theme') || 'light';
  applyTheme(saved);
  themeBtn.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme(next);
    localStorage.setItem('os-theme', next);
  });
  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    themeBtn.innerHTML = icon(t === 'light' ? 'moon' : 'sun', { size: 16, stroke: 1.9 });
  }

  spotBtn.addEventListener('click', () => document.dispatchEvent(new CustomEvent('os:spotlight')));
  document.getElementById('appleMenuBtn').addEventListener('click', () => openApp('about'));
}

function initHome() {
  document.getElementById('hsGreeting').innerHTML = '';
  document.getElementById('hsGreeting').append(
    greeting() + ', ',
    el('span', { class: 'accent-text', text: 'there' })
  );
  document.getElementById('hsDate').textContent = formatDate(new Date());
}

function buildTiles() {
  const grid = document.getElementById('homeGrid');
  clear(grid);
  APPS.forEach((app, i) => {
    const status = el('span', { class: 'tile-status', text: '…' });
    statusEls.set(app.id, status);
    const tile = el(
      'button',
      {
        class: 'tile tile-' + tileInk(app.c1),
        style: `background:${app.c1};animation-delay:${i * 45}ms`,
        'data-app': app.id,
      },
      el('span', { class: 'tile-ic', html: icon(app.iconName, { size: 30, stroke: 1.8 }) }),
      el('span', { class: 'tile-name', text: app.title }),
      status
    );
    tile.addEventListener('click', () => {
      if (app.special === 'spotlight') {
        document.dispatchEvent(new CustomEvent('os:spotlight'));
      } else {
        openApp(app.id);
      }
    });
    grid.appendChild(tile);
  });
}

function setStatus(appId, text) {
  const s = statusEls.get(appId);
  if (s) s.textContent = text;
}

function loadStatuses() {
  const stats = ctx.data.stats || {};
  const pc = stats.pinecone || {};
  setStatus('home', 'The full picture');
  setStatus('projects', `${(ctx.data.projects || []).length} projects`);
  setStatus('memories', `${stats.memories ?? (ctx.data.memories || []).length} memories`);
  setStatus('works', pc.totalRecords != null ? `${pc.totalRecords} works` : 'Your timeline');
  setStatus('strategy', 'Your living document');
  setStatus('spotlight', 'Ctrl+K · everywhere');
  setStatus('about', 'System and version');

  api
    .news()
    .then((res) => {
      if (!res || !res.ok) return setStatus('news', 'Claude Code news');
      const n = (res.items || []).length;
      const upd = res.lastUpdated ? ' · ' + relAge(res.lastUpdated) : '';
      setStatus('news', `${n} updates${upd}`);
    })
    .catch(() => setStatus('news', 'Claude Code news'));
}

export function openApp(appId, payload) {
  const app = appById(appId);
  if (!app) return;
  if (app.special === 'spotlight') {
    document.dispatchEvent(new CustomEvent('os:spotlight'));
    return;
  }
  let view = views.get(appId);
  if (view) {
    if (payload && view.ctrl && view.ctrl.setPayload) view.ctrl.setPayload(payload);
  } else {
    view = createView(app, payload);
    views.set(appId, view);
  }
  show(view);
  return view;
}

function createView(app, payload) {
  const back = el(
    'button',
    { class: 'back-btn', onclick: goHome, title: 'Back to home (Esc)' },
    el('span', { class: 'back-ic', html: icon('back', { size: 16, stroke: 2.2 }) }),
    'Home'
  );
  const glyph = el('span', {
    class: 'ab-glyph',
    style: `background:${app.c1}`,
    html: icon(app.iconName, { size: 17, stroke: 1.9 }),
  });
  const titleEl = el('div', { class: 'ab-title', text: app.title });
  const bar = el('div', { class: 'app-bar' }, back, glyph, titleEl, el('span', { class: 'ab-spacer' }));
  const body = el('div', { class: 'app-view-body' });
  const elx = el('section', { class: 'app-view' }, bar, body);
  document.getElementById('appLayer').appendChild(elx);

  const view = { app, el: elx, body, titleEl, ctrl: null };
  try {
    view.ctrl = app.render(body, payload) || null;
  } catch (e) {
    clear(body);
    body.appendChild(
      el('div', { class: 'empty' },
        el('div', { class: 'big', html: icon('about', { size: 40 }) }),
        el('h3', { text: 'Error loading app' }),
        el('p', { text: String(e.message || e) }))
    );
  }
  return view;
}

function show(view) {
  const home = document.getElementById('homeScreen');
  home.classList.add('away');
  for (const v of views.values()) v.el.classList.toggle('shown', v === view);
  currentView = view;
}

export function goHome() {
  for (const v of views.values()) v.el.classList.remove('shown');
  currentView = null;
  const home = document.getElementById('homeScreen');
  home.classList.remove('away');
  initHome(); // refresh greeting + date
}
