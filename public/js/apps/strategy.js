// Strategy app — renders the user's living strategy document.
import { api } from '../api.js';
import { el, clear, renderMarkdown } from '../util.js';
import { icon } from '../icons.js';

export function render(container) {
  const view = el('div', { class: 'app-single' });
  container.appendChild(view);

  view.appendChild(el('div', { class: 'loading-row', style: 'padding:24px' },
    el('span', { class: 'spinner' }), el('span', { text: 'Loading…' })));

  api.strategy().then((res) => {
    clear(view);
    view.appendChild(
      el('div', { class: 'app-header' },
        el('h1', { text: 'My strategy' }),
        el('p', { text: res.exists ? 'Your living strategy document' : 'The strategy document has not been created yet' })
      )
    );
    if (res.exists && res.body) {
      view.appendChild(el('div', { class: 'reader' }, el('div', { class: 'md', html: renderMarkdown(res.body) })));
    } else {
      view.appendChild(
        el('div', { class: 'empty' },
          el('div', { class: 'big', html: icon('strategy', { size: 42, stroke: 1.5 }) }),
          el('h3', { text: 'No strategy document yet' }),
          el('p', { text: 'Once your strategy document is created, it will show up here in an easy-to-read format.' })
        )
      );
    }
  }).catch((e) => {
    clear(view);
    view.appendChild(el('div', { class: 'empty' }, el('div', { class: 'big', html: icon('about', { size: 40, stroke: 1.5 }) }),
      el('h3', { text: 'Error' }), el('p', { text: String(e.message || e) })));
  });
}
