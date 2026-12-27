import { paths } from './learning-paths.ts';
import { topics, type Topic, type Editorial } from '../data/topics.ts';
import { searchable } from './search.mjs';

export interface Item {
  path: string;
  kind:
    'Articles' | 'Projects' | 'Talks' | 'Case studies' | 'Principles' | 'Book';
  title: string;
  description: string;
  body: string;
  links?: string[];
  topics: Topic[];
}

export function classify(
  title: string,
  summary: string,
  body: string,
  edit: Editorial = {},
): Topic[] {
  const fields = [title, summary, body].map((text) =>
    searchable(text)
      .toLowerCase()
      .replace(/[^\p{L}\d]+/gu, ' '),
  );
  const inferred = (Object.keys(topics) as Topic[])
    .map((id) => {
      const pattern = topics[id][1];
      return {
        id,
        weight: fields.reduce(
          (sum, text, i) => sum + (pattern.test(text) ? [4, 2, 1][i] : 0),
          0,
        ),
      };
    })
    .filter((t) => t.weight)
    .sort((a, b) => b.weight - a.weight)
    .map((t) => t.id);
  const included = [...new Set(edit.include)].filter(
    (id) => !edit.exclude?.includes(id),
  );
  return [...new Set([...included, ...inferred])]
    .filter((id) => !edit.exclude?.includes(id))
    .slice(0, Math.max(4, included.length));
}

type Kind = Item['kind'];
const preferred: Record<Kind, Kind[]> = {
  Articles: ['Talks', 'Projects', 'Principles', 'Case studies'],
  Projects: ['Articles', 'Talks', 'Principles', 'Case studies'],
  Talks: ['Articles', 'Projects', 'Principles', 'Book'],
  'Case studies': ['Projects', 'Principles', 'Talks', 'Articles'],
  Principles: ['Articles', 'Projects', 'Talks', 'Case studies'],
  Book: ['Talks', 'Articles', 'Principles', 'Case studies'],
};

function progression(a: Item, b: Item) {
  const from = a.topics[0],
    to = b.topics[0];
  if (!from || !to || from === to) return 0;
  let bonus = 0;
  for (const { steps } of paths) {
    const start = steps.indexOf(from),
      end = steps.indexOf(to);
    if (start < 0 || end <= start) continue;
    if (end === start + 1) return 35;
    bonus = 15;
  }
  return bonus;
}

export function score(a: Item, b: Item, explicit: boolean) {
  if (a.path === b.path) return 0;
  const primary = a.topics.length > 0 && a.topics[0] === b.topics[0];
  const common = a.topics.filter((t) => b.topics.includes(t)).length;
  const bonus = progression(a, b);
  if (!explicit && !common && !bonus) return 0;
  return (
    (explicit ? 100 : 0) +
    (primary ? 30 : 0) +
    10 * (primary ? common - 1 : common) +
    (a.kind === b.kind ? 0 : 10) +
    bonus
  );
}

export function continuesPath(a: Item, b: Item) {
  return progression(a, b) === 35;
}

export function connect(
  items: Item[],
  pairs: [string, string][],
  optional: string[] = [],
) {
  const byPath = new Map(items.map((item) => [item.path, item]));
  if (byPath.size !== items.length) throw new Error('Duplicate content path');
  const edges = new Map<string, Set<string>>();
  for (const [a, b] of pairs) {
    for (const path of [a, b])
      if (!byPath.has(path) && !optional.includes(path))
        throw new Error('Unknown reference: ' + path);
    if (a === b || edges.get(a)?.has(b))
      throw new Error('Duplicate or self reference: ' + a + ' ' + b);
    for (const [from, to] of [
      [a, b],
      [b, a],
    ]) {
      if (!edges.has(from)) edges.set(from, new Set());
      edges.get(from)!.add(to);
    }
  }
  return (path: string, omit: string[] = []) => {
    const item = byPath.get(path);
    if (!item) return;
    const explicit = edges.get(path);
    const limit = item.kind === 'Principles' ? 3 : 4;
    const excluded = new Set([...omit, ...(item.links ?? [])]);
    const ranked = items
      .filter((other) => !excluded.has(other.path))
      .map((other) => {
        const curated = explicit?.has(other.path) ?? false;
        return { other, curated, points: score(item, other, curated) };
      })
      .filter((row) => row.points > 0)
      .sort(
        (a, b) =>
          Number(b.curated) - Number(a.curated) ||
          b.points - a.points ||
          a.other.path.localeCompare(b.other.path, 'en'),
      );
    const selected: Item[] = [];
    const seen = new Set<Kind>();
    const take = (other: Item) => {
      if (selected.length < limit && !selected.includes(other)) {
        selected.push(other);
        seen.add(other.kind);
      }
    };
    const editorial = ranked.filter((row) => row.curated);
    // Keep the first published editorial association as the lead recommendation.
    const lead = [...(explicit ?? [])].find((key) =>
      editorial.some((row) => row.other.path === key),
    );
    if (lead) take(byPath.get(lead)!);
    for (const { other } of editorial) if (!seen.has(other.kind)) take(other);
    for (const { other } of editorial) take(other);
    for (const kind of preferred[item.kind]) {
      if (seen.has(kind)) continue;
      const best = ranked.find((row) => row.other.kind === kind);
      if (best) take(best.other);
    }
    for (const { other } of ranked) if (!seen.has(other.kind)) take(other);
    for (const { other } of ranked) take(other);
    return {
      item,
      related: selected,
      mentions: [...(explicit ?? [])].flatMap((key) => byPath.get(key) ?? []),
    };
  };
}
