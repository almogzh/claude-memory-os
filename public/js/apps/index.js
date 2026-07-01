// App registry — single source of truth for icons, tile colors, sizes, render fns.
import * as home from './home.js';
import * as projects from './projects.js';
import * as memories from './memories.js';
import * as works from './works.js';
import * as strategy from './strategy.js';
import * as about from './about.js';
import * as news from './news.js';
import * as skills from './skills.js';
import * as workflows from './workflows.js';

export const APPS = [
  { id: 'home', title: 'Overview', iconName: 'home', c1: '#f5a623', c2: '#ff8a5c', desktop: true, dock: true, w: 940, h: 660, render: home.render },
  { id: 'projects', title: 'Projects', iconName: 'projects', c1: '#5b8cff', c2: '#8ab0ff', desktop: true, dock: true, w: 960, h: 640, render: projects.render },
  { id: 'memories', title: 'Memories', iconName: 'memories', c1: '#7c83ff', c2: '#a6abff', desktop: true, dock: true, w: 1000, h: 640, render: memories.render },
  { id: 'works', title: 'Works', iconName: 'works', c1: '#c084fc', c2: '#e0a9ff', desktop: true, dock: true, w: 780, h: 660, render: works.render },
  { id: 'news', title: 'News', iconName: 'news', c1: '#fb7185', c2: '#fda4af', desktop: true, dock: true, w: 960, h: 660, render: news.render },
  { id: 'skills', title: 'Skills', iconName: 'skills', c1: '#14b8a6', c2: '#5eead4', desktop: true, dock: true, w: 960, h: 660, render: skills.render },
  { id: 'workflows', title: 'Workflows', iconName: 'workflows', c1: '#6366f1', c2: '#a5b4fc', desktop: true, dock: true, w: 960, h: 660, render: workflows.render },
  { id: 'spotlight', title: 'Search', iconName: 'search', c1: '#6b7280', c2: '#9aa3b2', dock: true, special: 'spotlight' },
  { id: 'strategy', title: 'Strategy', iconName: 'strategy', c1: '#ff9f43', c2: '#ff6b6b', desktop: true, dock: true, w: 780, h: 620, render: strategy.render },
  { id: 'about', title: 'About', iconName: 'about', c1: '#38bdf8', c2: '#7dd3fc', dock: true, dockEnd: true, w: 560, h: 600, render: about.render },
];
