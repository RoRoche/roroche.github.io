import { progressFor, readProgress, storageKey } from '../lib/progress.mjs';

type Step = {
  key: string;
  label: string;
  title: string;
  url: string;
  here: boolean;
};
type Path = { title: string; id: string; url: string; steps: Step[] };

function link(url: string, text: string) {
  const a = document.createElement('a');
  a.href = url;
  a.textContent = text;
  return a;
}
function action(label: string, run: () => void) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'learning-action';
  button.textContent = label;
  button.onclick = run;
  return button;
}
function status() {
  const box = document.createElement('div');
  box.className = 'learning-status';
  box.dataset.pagefindIgnore = '';
  return box;
}

function initialize(paths: Path[]) {
  const home = document.querySelector<HTMLElement>('[data-resume]');
  const directory = document
    .querySelector('.paths-grid article details')
    ?.closest('section');
  let saved = new Map<string, string>();
  function load() {
    saved = readProgress(localStorage.getItem(storageKey));
  }
  try {
    load();
    const probe = storageKey + ':probe';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
  } catch {
    return;
  }
  const renderers: Array<() => void> = [];
  const refresh = () => renderers.forEach((render) => render());
  function change(edit: () => void) {
    const previous = saved;
    try {
      load();
      edit();
      if (saved.size)
        localStorage.setItem(
          storageKey,
          JSON.stringify(Object.fromEntries(saved)),
        );
      else localStorage.removeItem(storageKey);
    } catch {
      saved = previous;
      window.alert('Progress could not be saved on this device.');
    }
    refresh();
  }
  function toggle(step: Step, host: Element) {
    const button = action('', () =>
      change(() => {
        if (saved.has(step.key)) saved.delete(step.key);
        else saved.set(step.key, step.url);
      }),
    );
    host.append(button);
    renderers.push(() => {
      button.textContent = saved.has(step.key)
        ? 'Completed · Undo'
        : 'Mark as completed';
      button.setAttribute(
        'aria-label',
        button.textContent + ' — ' + step.title,
      );
    });
  }
  function reset(host: Element, path?: Path) {
    const label = path ? 'Reset path' : 'Reset all learning progress';
    const button = action(label, () => {
      if (
        !window.confirm(
          path
            ? 'Reset progress for ' + path.title + '?'
            : 'Reset all learning progress on this device?',
        )
      )
        return;
      change(() => {
        if (path) path.steps.forEach((step) => saved.delete(step.key));
        else saved.clear();
      });
    });
    host.append(button);
    renderers.push(() => {
      button.hidden = path
        ? !path.steps.some((step) => saved.has(step.key))
        : !saved.size;
    });
  }
  if (directory) reset(directory);
  for (const path of paths) {
    const card = document.querySelector<HTMLElement>('.paths-grid #' + path.id);
    for (const step of path.steps) {
      if (card && directory) {
        const resource = Array.from(card.querySelectorAll('details a')).find(
          (a) => a.getAttribute('href') === step.url,
        );
        const host = document.createElement('div');
        if (resource) resource.after(host);
        else card.append(host);
        toggle(step, host);
      }
      if (step.here && !card) {
        const anchor = step.url.split('#')[1];
        const parent = anchor
          ? document.getElementById(anchor)
          : document.querySelector('main');
        if (!parent) continue;
        const panel = status();
        panel.classList.add('learning-resource');
        if (!anchor) panel.classList.add('container');
        panel.append(link(path.url, path.title + ' →'));
        toggle(step, panel);
        if (anchor) parent.append(panel);
        else document.querySelector('[data-learning]')?.before(panel);
      }
    }
    if (!card && !home) continue;
    const box = status();
    const meter = document.createElement('progress');
    meter.max = path.steps.length;
    meter.setAttribute('aria-label', path.title);
    const summary = document.createElement('span');
    summary.setAttribute('role', 'status');
    const links = document.createElement('div');
    box.append(meter, summary, links);
    if (card) {
      card.querySelector('ol')!.before(box);
      reset(card, path);
    } else home?.append(box);
    renderers.push(() => {
      const { count, next, updated } = progressFor(path.steps, saved);
      meter.value = count;
      summary.textContent = next
        ? count + ' of ' + path.steps.length + ' completed'
        : 'Learning path completed';
      card
        ?.querySelectorAll('li')
        .forEach((li, i) =>
          li.toggleAttribute('data-done', saved.has(path.steps[i].key)),
        );
      links.replaceChildren();
      if (next && count)
        links.append(
          link(
            next.url,
            home
              ? 'Continue learning · ' + path.title + ' →'
              : 'Continue learning →',
          ),
        );
      if (!next) {
        const other = paths.find(
          (p) => p !== path && progressFor(p.steps, saved).next,
        );
        links.append("You've completed all three steps.");
        if (other)
          links.append(
            link(
              other.url,
              'Explore another learning path · ' + other.title + ' →',
            ),
          );
      }
      for (const step of updated)
        links.append(link(step.url, 'New resource · ' + step.label + ' →'));
      if (home) box.hidden = !count || !next;
    });
  }
  if (home)
    renderers.push(() => {
      home.hidden = !home.querySelector('.learning-status:not([hidden])');
    });
  refresh();
  function sync() {
    try {
      load();
      refresh();
    } catch {
      return;
    }
  }
  window.addEventListener('pageshow', sync);
  window.addEventListener('storage', sync);
}
const data =
  document.querySelector<HTMLElement>('[data-learning]')?.dataset.learning;
if (data) initialize(JSON.parse(data));
