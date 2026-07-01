// Workflows app — an HONEST prompt composer for the workflow-tactics skill.
// This app does NOT run agents, show progress, or fake any execution. It only
// COMPOSES a prompt from your task + mode + level, which you then paste into
// Claude Code yourself. The sidebar lists past workflow-tactics runs that were
// already recorded in your session memory (read-only). Data: /api/workflows.
import { api } from '../api.js';
import { el, clear, relAge, shortDate } from '../util.js';
import { icon as svgIcon, iconEl } from '../icons.js';

// The two prompt templates. <task> and <level> are filled in live.
const ANALYZE_TEMPLATE = 'Analyze <task> with a <level> workflow';
const BUILD_TEMPLATE = 'Build <task> with a <level> workflow';

// One-line description shown in-app for each template.
const MODE_DESC = {
  analyze: 'Analyze / plan mode — agents research, map and recommend without touching files.',
  build: 'Build / modify mode — agents actually write and change files.',
};

// Visible cost/level table. Estimates are token budgets, not promises.
const LEVELS = [
  { id: 'basic', label: 'Basic', cost: '~6M', note: '6 tactics, light run' },
  { id: 'medium', label: 'Medium', cost: '~12M', note: 'balances depth vs cost' },
  { id: 'high', label: 'High', cost: '~20M', note: 'most thorough, most expensive' },
];

const MODES = [
  { id: 'analyze', label: 'Analyze / plan', template: ANALYZE_TEMPLATE },
  { id: 'build', label: 'Build / modify files', template: BUILD_TEMPLATE },
];

// Copy text to the clipboard (async API first, hidden-textarea fallback). Never
// throws — resolves true on success, false otherwise. Same path as the Skills app.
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

function levelLabel(id) {
  const l = LEVELS.find((x) => x.id === id);
  return l ? l.label.toLowerCase() : id;
}

// Build the live prompt string for the current mode/level/task.
function composePrompt(mode, level, task) {
  const m = MODES.find((x) => x.id === mode) || MODES[0];
  const taskText = (task || '').trim() || '<your task>';
  return m.template
    .replace('<task>', taskText)
    .replace('<level>', levelLabel(level));
}

export function render(container, payload) {
  let mode = 'analyze';
  let level = 'medium';
  let task = '';
  let runs = [];

  const main = el('div', { class: 'app-main' });
  const sidebar = el('div', { class: 'app-sidebar' });
  const root = el('div', { class: 'app' }, main, sidebar);
  container.appendChild(root);

  // The read-only prompt box + copy button, rebuilt content on every change.
  const promptBox = el('div', { class: 'wf-prompt', dir: 'auto' });
  const copyBtn = el('button', { class: 'wf-copy' },
    iconEl('link', { size: 14, stroke: 1.9 }),
    el('span', { class: 'wf-copy-label', text: 'Copy prompt' })
  );

  function refreshPrompt() {
    promptBox.textContent = composePrompt(mode, level, task);
  }

  copyBtn.addEventListener('click', async () => {
    const ok = await copyText(composePrompt(mode, level, task));
    const label = copyBtn.querySelector('.wf-copy-label');
    if (ok) {
      copyBtn.classList.add('wf-copied');
      label.textContent = 'Copied';
      setTimeout(() => { copyBtn.classList.remove('wf-copied'); label.textContent = 'Copy prompt'; }, 1400);
    } else {
      label.textContent = 'Copy failed';
      setTimeout(() => { label.textContent = 'Copy prompt'; }, 1400);
    }
  });

  function modeToggle() {
    const wrap = el('div', { class: 'wf-modes' });
    for (const m of MODES) {
      const btn = el('button',
        { class: 'wf-mode' + (m.id === mode ? ' active' : '') , text: m.label });
      btn.addEventListener('click', () => { mode = m.id; buildMain(); });
      wrap.appendChild(btn);
    }
    return el('div', { class: 'wf-field' },
      el('div', { class: 'wf-label', text: 'Mode' }),
      wrap,
      el('p', { class: 'wf-desc', text: MODE_DESC[mode] })
    );
  }

  function levelTable() {
    const rows = LEVELS.map((l) => {
      const row = el('button',
        { class: 'wf-level' + (l.id === level ? ' active' : '') });
      row.appendChild(el('span', { class: 'wf-level-name', text: l.label }));
      row.appendChild(el('span', { class: 'wf-level-cost', text: l.cost + ' tokens' }));
      row.appendChild(el('span', { class: 'wf-level-note', text: l.note }));
      row.addEventListener('click', () => { level = l.id; buildMain(); });
      return row;
    });
    return el('div', { class: 'wf-field' },
      el('div', { class: 'wf-label', text: 'Workflow level (estimated cost)' }),
      el('div', { class: 'wf-cost-table' }, ...rows)
    );
  }

  function taskField() {
    const ta = el('textarea', {
      class: 'wf-task', rows: '3', dir: 'auto',
      placeholder: 'What needs doing? e.g. a login module with JWT…',
      value: task,
      oninput: (e) => { task = e.target.value; refreshPrompt(); },
    });
    return el('div', { class: 'wf-field' },
      el('div', { class: 'wf-label', text: 'The task' }),
      ta
    );
  }

  function promptField() {
    return el('div', { class: 'wf-field' },
      el('div', { class: 'wf-prompt-head' },
        el('div', { class: 'wf-label', text: 'Generated prompt (read-only)' }),
        copyBtn
      ),
      promptBox,
      el('p', { class: 'wf-note', text: 'Copy the text and paste it into Claude Code — this app never runs anything itself.' })
    );
  }

  function buildMain() {
    clear(main);
    main.appendChild(el('div', { class: 'app-header' },
      el('h1', { text: 'Workflows' }),
      el('p', { text: 'A prompt composer for workflow-tactics. Pick a mode, level and task — get a prompt ready to copy.' })
    ));
    const body = el('div', { class: 'wf-body' },
      modeToggle(),
      levelTable(),
      taskField(),
      promptField()
    );
    main.appendChild(body);
    refreshPrompt();
  }

  function runRow(it) {
    const when = it.date ? (relAge(it.date) || shortDate(it.date)) : '';
    const tags = (it.tags || []).slice(0, 5).map((t) =>
      el('span', { class: 'mini-tag', text: t }));
    return el('div', { class: 'wf-run' },
      el('div', { class: 'wf-run-top' },
        el('span', { class: 'wf-run-title', text: it.title || '(untitled)' }),
        when ? el('span', { class: 'wf-run-when' }, iconEl('clock', { size: 12, stroke: 1.9 }), ' ' + when) : null
      ),
      tags.length ? el('div', { class: 'wf-run-tags' }, ...tags) : null
    );
  }

  function buildSidebar() {
    clear(sidebar);
    sidebar.appendChild(el('div', { class: 'side-group', text: 'Recent runs' }));
    const list = runs.slice();
    if (!list.length) {
      sidebar.appendChild(el('div', { class: 'wf-empty' },
        el('div', { class: 'wf-empty-ic', html: svgIcon('workflows', { size: 30, stroke: 1.5 }) }),
        el('p', { text: 'No workflow-tactics runs yet' })
      ));
      return;
    }
    for (const it of list) sidebar.appendChild(runRow(it));
  }

  function start() {
    buildMain();
    buildSidebar();
  }

  buildMain();
  buildSidebar();
  api.workflows()
    .then((res) => {
      runs = res && Array.isArray(res.items) ? res.items : [];
      buildSidebar();
    })
    .catch(() => { runs = []; buildSidebar(); });

  return { setPayload: (pl) => { payload = pl; start(); } };
}
