import { topics, type Topic, type Editorial } from '../data/topics.ts';
import { searchable } from './search.mjs';

export interface Item {
  path: string;
  kind:
    'Articles' | 'Projects' | 'Talks' | 'Case studies' | 'Principles' | 'Book';
  title: string;
  description: string;
  body: string;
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

export function score(a: Item, b: Item, explicit: boolean) {
  if (a.path === b.path) return 0;
  const primary = a.topics.length > 0 && a.topics[0] === b.topics[0];
  const common = a.topics.filter((t) => b.topics.includes(t)).length;
  return (
    (explicit ? 100 : 0) +
    (primary ? 30 : 0) +
    10 * (primary ? common - 1 : common) +
    (a.kind === b.kind ? 0 : 5)
  );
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
    const ranked = items
      .filter((other) => !omit.includes(other.path))
      .map((other) => ({
        other,
        points: score(item, other, !!explicit?.has(other.path)),
      }))
      .filter((row) => row.points >= 10)
      .sort(
        (a, b) =>
          b.points - a.points || a.other.path.localeCompare(b.other.path, 'en'),
      );
    const selected: Item[] = [];
    for (const { other, points } of ranked) {
      if (points >= 100 || !selected.some((s) => s.kind === other.kind))
        selected.push(other);
      if (selected.length === 4) break;
    }
    for (const { other } of ranked) {
      if (selected.length === 4) break;
      if (!selected.includes(other)) selected.push(other);
    }
    return {
      item,
      related: selected,
      mentions: items.filter((i) => explicit?.has(i.path)),
    };
  };
}
