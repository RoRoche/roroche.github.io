import { topics, type Topic } from '../data/topics.ts';
import { guides } from '../data/topic-guides.ts';
import type { Item } from './recommendations';

export const formats: Record<Item['kind'], [string, string]> = {
  Articles: ['article', 'Articles'],
  Projects: ['project', 'Open source'],
  Talks: ['talk', 'Speaking'],
  'Case studies': ['case study', 'Case studies'],
  Principles: ['principle', 'Engineering principles'],
  Book: ['book', 'Book'],
};
export function topicGuide(id: Topic, items: Item[]) {
  const guide = guides[id];
  const resources = items
    .filter((i) => i.topics.includes(id))
    .sort(
      (a, b) =>
        a.topics.indexOf(id) - b.topics.indexOf(id) ||
        a.title.localeCompare(b.title, 'en'),
    );
  const groups = (Object.keys(formats) as Item['kind'][])
    .map((kind) => {
      const [single, label] = formats[kind];
      const entries = resources.filter((i) => i.kind === kind);
      return {
        kind,
        label,
        entries,
        count:
          entries.length +
          ' ' +
          (entries.length === 1 ? single : kind.toLowerCase()),
      };
    })
    .filter((g) => g.entries.length);
  const start: Item[] = [];
  for (const path of guide.start ?? []) {
    const item = resources.find((i) => i.path === path);
    if (item && !start.includes(item)) start.push(item);
  }
  for (const item of resources)
    if (!start.some((p) => p.kind === item.kind)) start.push(item);
  const candidates = (Object.keys(topics) as Topic[]).filter(
    (key) => key !== id,
  );
  const shared = candidates
    .map((key) => ({
      key,
      count: resources.filter((i) => i.topics.includes(key)).length,
    }))
    .filter((row) => row.count)
    .sort((a, b) => b.count - a.count);
  const curated = (guide.related ?? []).filter(
    (key) => key !== id && items.some((i) => i.topics.includes(key)),
  );
  const related = [...new Set([...curated, ...shared.map((r) => r.key)])].slice(
    0,
    Math.max(3, curated.length),
  );
  return {
    id,
    title: topics[id][0],
    ...guide,
    groups,
    total: resources.length,
    start: [...new Set([...start, ...resources])].slice(0, 3),
    related,
  };
}
