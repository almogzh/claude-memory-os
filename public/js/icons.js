// Hand-drawn line-icon set (stroke, 24×24, currentColor) — replaces all emoji.
// Refined "graphite" aesthetic: 1.7px round strokes, consistent optical weight.

const PATHS = {
  // --- App / nav ---
  home: '<path d="M3 10.7 12 4l9 6.7V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9.4 21v-6.4h5.2V21"/>',
  projects:
    '<rect x="3.2" y="3.2" width="7.2" height="7.2" rx="2"/><rect x="13.6" y="3.2" width="7.2" height="7.2" rx="2"/><rect x="3.2" y="13.6" width="7.2" height="7.2" rx="2"/><rect x="13.6" y="13.6" width="7.2" height="7.2" rx="2"/>',
  memories:
    '<path d="M12 3.2l1.9 4.9 4.9 1.9-4.9 1.9L12 16.8l-1.9-4.9L5.2 10l4.9-1.9z"/><path d="M18.3 14.2l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z"/>',
  works:
    '<path d="M3.2 12a8.8 8.8 0 1 1 2.9 6.5"/><path d="M3.2 12V7.6m0 4.4h4.4"/><path d="M12 7.8v4.4l3 1.8"/>',
  search: '<circle cx="11" cy="11" r="7.2"/><path d="m21 21-4.5-4.5"/>',
  strategy:
    '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".7" fill="currentColor" stroke="none"/>',
  about:
    '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.2"/><circle cx="12" cy="7.6" r="1.05" fill="currentColor" stroke="none"/>',
  news:
    '<path d="M16.5 8.5H19a1 1 0 0 1 1 1V18a2.5 2.5 0 0 1-2.5 2.5H6.5A2.5 2.5 0 0 1 4 18V5.2a.8.8 0 0 1 .8-.8h10.9a.8.8 0 0 1 .8.8z"/><path d="M7.4 8.6h6M7.4 12h6M7.4 15.4h3.4"/>',
  skills:
    '<rect x="4.6" y="4.6" width="9.4" height="9.4" rx="1.8"/><path d="M16.4 6.6h2.2a.8.8 0 0 1 .8.8v2.2M19.4 14.2v3.4a1.8 1.8 0 0 1-1.8 1.8h-3.4"/><path d="M9.3 7.2l.7 1.7 1.7.7-1.7.7-.7 1.7-.7-1.7-1.7-.7 1.7-.7z"/>',
  workflows:
    '<circle cx="6" cy="6" r="2.2"/><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="12" r="2.2"/><path d="M8.2 6h3.4a2 2 0 0 1 2 2v0a2 2 0 0 0 2 2H16M8.2 18h3.4a2 2 0 0 0 2-2v0a2 2 0 0 1 2-2H16"/>',

  // --- Per-project ---
  layers: '<path d="M12 3 3 7.8l9 4.8 9-4.8L12 3Z"/><path d="M3 12.2l9 4.8 9-4.8"/><path d="M3 16.4l9 4.8 9-4.8"/>',
  ruler:
    '<path d="M3 8.6h18a1 1 0 0 1 1 1v4.8a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V9.6a1 1 0 0 1 1-1Z"/><path d="M7 8.6v3M11 8.6v4M15 8.6v3M19 8.6v4"/>',
  book:
    '<path d="M12 6.6C10.4 5.1 7.8 4.6 5 5.2v12.4c2.8-.6 5.4-.1 7 1.4 1.6-1.5 4.2-2 7-1.4V5.2c-2.8-.6-5.4-.1-7 1.4Z"/><path d="M12 6.6v12.4"/>',
  door:
    '<path d="M5.5 21V4.2a1 1 0 0 1 1-1H15a1 1 0 0 1 1 1V21"/><path d="M4 21h15"/><circle cx="13" cy="12.4" r=".95" fill="currentColor" stroke="none"/>',
  os: '<rect x="3" y="4.4" width="18" height="15.2" rx="3"/><path d="M3 9.3h18"/><circle cx="6.2" cy="6.85" r=".62" fill="currentColor" stroke="none"/><circle cx="8.7" cy="6.85" r=".62" fill="currentColor" stroke="none"/><circle cx="11.2" cy="6.85" r=".62" fill="currentColor" stroke="none"/>',
  palette:
    '<rect x="3.2" y="3.2" width="7" height="7" rx="1.6"/><rect x="13.8" y="3.2" width="7" height="7" rx="1.6"/><rect x="3.2" y="13.8" width="7" height="7" rx="1.6"/><circle cx="17.3" cy="17.3" r="3.5"/>',
  building:
    '<path d="M4 21V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16"/><path d="M14 9.5h4a1 1 0 0 1 1 1V21"/><path d="M3 21h18"/><rect x="6.6" y="7" width="1.8" height="1.8" rx=".3" fill="currentColor" stroke="none"/><rect x="10" y="7" width="1.8" height="1.8" rx=".3" fill="currentColor" stroke="none"/><rect x="6.6" y="11" width="1.8" height="1.8" rx=".3" fill="currentColor" stroke="none"/><rect x="10" y="11" width="1.8" height="1.8" rx=".3" fill="currentColor" stroke="none"/>',

  // --- Memory categories ---
  user: '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
  feedback:
    '<path d="M9 6.5h10M9 12h10M9 17.5h7"/><path d="M4 6l1 1 2-2M4 11.5l1 1 2-2M4 17l1 1 2-2"/>',
  reference: '<path d="M6.5 3h11a1 1 0 0 1 1 1v17l-6.5-3.7L5.5 21V4a1 1 0 0 1 1-1Z"/>',
  pentest: '<path d="M12 3l8 3v6c0 5-3.5 8.2-8 9.2-4.5-1-8-4.2-8-9.2V6z"/><path d="M9 12l2 2 4-4"/>',

  // --- UI glyphs ---
  back: '<path d="M9 5.5 15.5 12 9 18.5"/>', // RTL "back" points right
  folder: '<path d="M3 7.5a2 2 0 0 1 2-2h3.6l2 2H19a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  link: '<path d="M9.5 14.5l5-5"/><path d="M11.5 7.5l1-1a3.5 3.5 0 0 1 5 5l-1 1"/><path d="M12.5 16.5l-1 1a3.5 3.5 0 0 1-5-5l1-1"/>',
  moon: '<path d="M20.5 13.2A8.2 8.2 0 1 1 10.8 3.5 6.6 6.6 0 0 0 20.5 13.2Z"/>',
  sun: '<circle cx="12" cy="12" r="4.4"/><path d="M12 2.4v2.2M12 19.4v2.2M2.4 12h2.2M19.4 12h2.2M5.1 5.1l1.5 1.5M17.4 17.4l1.5 1.5M18.9 5.1l-1.5 1.5M6.6 17.4l-1.5 1.5"/>',
  clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.2v5l3.2 2"/>',
  chevronDown: '<path d="m6 9.5 6 6 6-6"/>',
  sparkle: '<path d="M12 4l1.6 4.4L18 10l-4.4 1.6L12 16l-1.6-4.4L6 10l4.4-1.6z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
};

// Returns an inline <svg> string with the given icon path(s).
export function icon(name, opts = {}) {
  const { size = 24, stroke = 1.7, cls = '' } = opts;
  const body = PATHS[name] || PATHS.about;
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

// Returns the icon as a real <svg> element — for use as a DOM child.
// (Passing the icon() string as a child renders it as escaped text.)
export function iconEl(name, opts = {}) {
  const t = document.createElement('template');
  t.innerHTML = icon(name, opts);
  return t.content.firstChild;
}

export function hasIcon(name) {
  return Boolean(PATHS[name]);
}
