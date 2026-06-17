// Boot sequence + wiring everything together (Console shell).
import { api } from './api.js';
import { ctx } from './ctx.js';
import { initShell, openApp } from './shell.js';
import { initSpotlight } from './spotlight.js';

function normKey(s) {
  return (s || '').toLowerCase().replace(/[\s_-]+/g, '');
}

// Resolve a wikilink target ([[name]]) to a loaded item across projects+memories.
ctx.resolveLink = (name) => {
  const all = [...(ctx.data.projects || []), ...(ctx.data.memories || [])];
  const k = normKey(name);
  return all.find((it) => normKey(it.name) === k || normKey(it.id) === k) || null;
};

// Open any item by id — routes to the right app (projects vs memories).
ctx.openItem = (id, type) => {
  if (type === 'project') openApp('projects', { id });
  else openApp('memories', { id });
};
ctx.openApp = (id, payload) => openApp(id, payload);

async function preload() {
  // Load projects + memories up front so cross-links, tiles and spotlight resolve instantly.
  try {
    const [proj, mem, stats] = await Promise.all([api.projects(), api.memories(), api.stats()]);
    ctx.data.projects = proj.items || [];
    ctx.data.memories = mem.items || [];
    ctx.data.labels = mem.labels || {};
    ctx.data.stats = stats;
  } catch (e) {
    console.warn('preload failed', e);
  }
}

function finishBoot() {
  const boot = document.getElementById('boot');
  const desktop = document.getElementById('desktop');
  desktop.hidden = false;
  boot.classList.add('fade');
  setTimeout(() => (boot.hidden = true), 650);
}

async function main() {
  await preload();

  // Shell first so its Escape handler runs before spotlight's.
  initShell();
  initSpotlight();

  // Minimum splash time so the boot feels intentional, not janky.
  setTimeout(finishBoot, 700);
}

window.addEventListener('DOMContentLoaded', main);
