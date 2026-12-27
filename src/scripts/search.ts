import { normalizeQuery, searchQuery } from '../lib/search-query.mjs';
interface Hit {
  meta: {
    title: string;
    kind: string;
    path: string;
    icon?: string;
    headline?: string;
  };
  excerpt: string;
}
interface Engine {
  search: (
    query: string,
    options?: { filters: { topic: string } },
  ) => Promise<{ results: { data: () => Promise<Hit> }[] }>;
}
const trigger = document.querySelector<HTMLButtonElement>('#search-trigger')!;
const dialog = document.querySelector<HTMLDialogElement>('#search')!;
const input = dialog.querySelector('input')!;
const suggestions = dialog.querySelector<HTMLElement>('#suggestions')!;
const actions = dialog.querySelector<HTMLElement>('#actions')!;
const kinds = dialog.querySelector<HTMLElement>('#kinds')!;
const feedback = dialog.querySelector<HTMLElement>('[role=status]')!;
const matches = dialog.querySelector<HTMLElement>('#matches')!;
let engine: Promise<Engine> | undefined;
let revision = 0;
let timer: number;
trigger.hidden = false;
// The shortcut follows the host keyboard, even when the browser emulates another device.
const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
trigger.querySelector('kbd')!.textContent = shortcut;

function show(hits: Hit[], kind = 'All') {
  const counts = new Map([['All', hits.length]]);
  for (const { meta } of hits)
    counts.set(meta.kind, (counts.get(meta.kind) ?? 0) + 1);
  kinds.replaceChildren();
  matches.replaceChildren();
  for (const [name, count] of counts) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name + ' (' + count + ')';
    button.setAttribute('aria-pressed', String(name === kind));
    button.onclick = () => {
      show(hits, name);
      kinds.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus();
    };
    kinds.append(button);
  }
  const selected = hits.filter(
    (hit) => kind === 'All' || hit.meta.kind === kind,
  );
  feedback.textContent =
    selected.length === 1 ? '1 result' : selected.length + ' results';
  for (const { meta, excerpt } of selected) {
    const link = document.createElement('a');
    link.href = meta.path;
    const tag = document.createElement('small');
    const icon = suggestions.querySelector(
      '[data-icon="' + meta.icon + '"] svg',
    );
    if (icon) tag.append(icon.cloneNode(true));
    tag.append(meta.kind);
    const summary = document.createElement('span');
    for (const [i, text] of excerpt.split(/<\/?mark>/).entries()) {
      if (i % 2) {
        const mark = document.createElement('mark');
        mark.textContent = text;
        summary.append(mark);
      } else summary.append(text);
    }
    link.append(tag, meta.title, summary);
    matches.append(link);
  }
}

async function search(query: string, version: number, topic?: string) {
  try {
    engine ??= import(/* @vite-ignore */ dialog.dataset.engine!);
    const term = searchQuery(query);
    const { results } = await (
      await engine
    ).search(term, topic ? { filters: { topic } } : undefined);
    if (version !== revision) return;
    const hits = await Promise.all(results.map((item) => item.data()));
    if (version !== revision) return;
    const exact = hits.findIndex(
      (hit) =>
        hit.meta.kind === 'Topics' &&
        normalizeQuery(hit.meta.title) === normalizeQuery(term),
    );
    if (exact >= 0) {
      const [hit] = hits.splice(exact, 1);
      hits.unshift({ ...hit, excerpt: hit.meta.headline ?? hit.excerpt });
    }
    if (hits.length) show(hits);
    else feedback.textContent = 'No results. Try another term.';
  } catch {
    if (version !== revision) return;
    engine = undefined;
    feedback.textContent =
      'Search unavailable. Try again or type > for actions.';
  }
}

let scope: string | undefined;
const scopeLabel = dialog.querySelector<HTMLElement>('#search-scope')!;
function update() {
  const version = ++revision;
  clearTimeout(timer);
  const query = input.value.trim();
  kinds.replaceChildren();
  matches.replaceChildren();
  feedback.textContent = '';
  suggestions.hidden = !!query || !!scope;
  actions.hidden = !query.startsWith('>');
  dialog.querySelector('.search-body')!.scrollTop = 0;
  if (!query && !scope) return;
  if (!actions.hidden) {
    const term = query.slice(1).trim().toLowerCase();
    for (const item of actions.querySelectorAll<HTMLElement>('a,button'))
      item.hidden = !item.textContent?.toLowerCase().includes(term);
    if (!actions.querySelector(':not([hidden])'))
      feedback.textContent = 'No actions found.';
  } else if (/[\p{L}\d]/u.test(query) || (!query && scope)) {
    feedback.textContent = 'Searching…';
    timer = window.setTimeout(
      () => search(query || scope || '', version, scope),
      120,
    );
  } else feedback.textContent = 'No results. Try another term.';
}
input.oninput = () => update();
for (const button of suggestions.querySelectorAll('button'))
  button.onclick = () => {
    input.value = button.textContent ?? '';
    update();
    input.focus();
  };
scopeLabel.querySelector('button')!.onclick = () => {
  scope = undefined;
  scopeLabel.hidden = true;
  update();
  input.focus();
};
let returnFocus = trigger;
function openSearch(button: HTMLButtonElement, topic?: string) {
  returnFocus = button;
  scope = topic;
  scopeLabel.hidden = !scope;
  scopeLabel.querySelector('span')!.textContent = scope
    ? 'Searching within ' + scope
    : '';
  input.value = '';
  update();
  dialog.showModal();
  input.focus();
}
trigger.onclick = () => openSearch(trigger);
for (const badge of document.querySelectorAll<HTMLButtonElement>(
  '[data-search-topic]',
)) {
  badge.hidden = false;
  badge.onclick = () => openSearch(badge, badge.dataset.searchTopic);
}
dialog.onclose = () => {
  // A queued close event can arrive after the next keyboard shortcut.
  if (dialog.open) return;
  revision++;
  clearTimeout(timer);
  returnFocus.focus({ preventScroll: true });
};
dialog.querySelector('button')!.onclick = () => dialog.close();
actions.querySelector('button')!.onclick = () => {
  dialog.close();
  document.querySelector<HTMLButtonElement>('[data-theme-toggle]')?.click();
};
dialog.onclick = (event) => {
  if (event.target instanceof Element && event.target.closest('a'))
    dialog.close();
};
document.addEventListener('keydown', (event) => {
  const mod = event.metaKey || event.ctrlKey;
  const typing =
    event.target instanceof HTMLElement &&
    (event.target.isContentEditable ||
      event.target.matches('input,textarea,select'));
  if (
    (mod && event.key.toLowerCase() === 'k') ||
    (event.key === '/' && !typing && !mod && !event.altKey)
  ) {
    event.preventDefault();
    if (dialog.open) input.focus();
    else trigger.click();
    return;
  }
  if (!dialog.open) return;
  if (event.key === 'Tab') {
    const controls = Array.from(
      dialog.querySelectorAll<HTMLElement>('input,button,a'),
    ).filter((item) => item.getClientRects().length);
    const last = controls.at(-1);
    if (event.shiftKey && document.activeElement === input) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      input.focus();
    }
    return;
  }
  if (event.key === 'Escape') {
    event.preventDefault();
    dialog.close();
    return;
  }
  const items = Array.from(
    dialog.querySelectorAll<HTMLElement>(
      '.search-body a,#actions button,#suggestions button',
    ),
  ).filter((item) => item.getClientRects().length);
  const current = items.indexOf(document.activeElement as HTMLElement);
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const next = event.key === 'ArrowDown' ? current + 1 : current - 1;
    if (next < 0 || next >= items.length) input.focus();
    else items[next].focus();
  }
  if (
    event.key === 'Enter' &&
    (document.activeElement === input || current >= 0)
  ) {
    event.preventDefault();
    const item = items[Math.max(current, 0)];
    if (mod && item instanceof HTMLAnchorElement)
      window.open(item.href, '_blank', 'noopener');
    else item?.click();
  }
});
