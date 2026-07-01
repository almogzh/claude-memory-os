// Thin wrappers around the local server API.
async function get(path) {
  const res = await fetch(path, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(path + ' → ' + res.status);
  return res.json();
}
async function post(path, body) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  });
  return res.json();
}

export const api = {
  stats: () => get('/api/stats'),
  projects: () => get('/api/projects'),
  memories: () => get('/api/memories'),
  item: (id) => get('/api/item?id=' + encodeURIComponent(id)),
  works: () => get('/api/works'),
  strategy: () => get('/api/strategy'),
  news: () => get('/api/news'),
  skills: () => get('/api/skills'),
  workflows: () => get('/api/workflows'),
  search: (q) => post('/api/search', { q }),
  open: (path) => post('/api/open', { path }),
};
