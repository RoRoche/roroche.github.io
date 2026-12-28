import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import matter from 'gray-matter';

export function readDecks(root) {
  const decks = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const id = entry.name;
    if (
      !entry.isDirectory() ||
      ['common', 'wishlist', 'whishlist'].includes(id) ||
      id.startsWith('.')
    )
      continue;
    const slides = join(root, id, 'slides.md');
    if (!existsSync(slides)) continue;
    const { duration } = matter.read(slides).data;
    const minutes = Number(/^(\d+)min$/.exec(duration)?.[1]);
    function translation(lang) {
      const [heading, ...paragraphs] = readFileSync(
        join(root, id, 'abstract-' + lang + '.md'),
        'utf8',
      )
        .trim()
        .split(/\r?\n\s*\r?\n/);
      if (
        !/^[a-z0-9-]+$/.test(id) ||
        !/^# .+/.test(heading) ||
        !paragraphs.length ||
        !((minutes >= 10 && minutes <= 15) || (minutes >= 30 && minutes <= 50))
      )
        throw new Error('Review Slidev metadata for ' + id);
      const plain = (text) =>
        text
          .replace(/^## /, '')
          .replaceAll('**', '')
          .replaceAll('`', '')
          .replace(/^_(.*)_/, '$1')
          .replace(/\s+/g, ' ')
          .trim();
      let title = plain(heading.slice(2));
      if (
        id === 'nobody-should-release-from-their-laptop' &&
        !title.endsWith('🚀')
      )
        title += ' 🚀';
      if (id === 'why-quality-makes-you-faster') {
        title =
          title
            .replace(
              /^why quality makes you faster/i,
              'Why quality makes you faster',
            )
            .replace(/\s*[🚀⚡]\uFE0F?$/u, '') + ' ⚡';
      }
      if (id === 'mutation-testing' && lang === 'en')
        title = 'Your tests are lying to you 🧬';
      return {
        title,
        abstract: paragraphs.map(plain),
      };
    }
    decks.push({ id, minutes, en: translation('en'), fr: translation('fr') });
  }
  if (!decks.length) throw new Error('No Slidev decks found');
  return decks.sort(
    (a, b) => b.minutes - a.minutes || a.id.localeCompare(b.id, 'en'),
  );
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const decks = readDecks(
    process.argv[2] ?? join(homedir(), 'workspace/gitlab.com/talks'),
  );
  writeFileSync(
    new URL('../src/data/decks.json', import.meta.url),
    JSON.stringify(decks, null, 2) + '\n',
  );
  console.log('Imported ' + decks.length + ' Slidev decks');
}
