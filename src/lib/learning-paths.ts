import { topics, type Topic } from '../data/topics.ts';
import { topicGuide } from './topic-guide.ts';
import type { Item } from './recommendations';

interface Path {
  id: string;
  title: string;
  intro: string;
  steps: [Topic, Topic, Topic];
}

export const paths: Path[] = [
  {
    id: 'designing-better-software',
    title: 'Designing Better Software',
    intro:
      'Trace a design decision from a system boundary to the responsibilities of a single object.',
    steps: ['architecture', 'oop', 'elegant-objects'],
  },
  {
    id: 'building-confidence',
    title: 'Building Confidence',
    intro:
      'Decide what quality means for a change, write tests for it, then check whether they catch a fault.',
    steps: ['quality', 'testing', 'mutation-testing'],
  },
  {
    id: 'engineering-excellence',
    title: 'Engineering Excellence',
    intro:
      'Take a practice from code review and turn it into a repeatable check in your pipeline.',
    steps: ['craftsmanship', 'quality', 'automation'],
  },
  {
    id: 'improving-developer-experience',
    title: 'Improving Developer Experience',
    intro:
      'Find a recurring frustration, automate the repetitive work and share the solution as a library.',
    steps: ['developer-experience', 'automation', 'open-source'],
  },
  {
    id: 'growing-engineering-teams',
    title: 'Growing Engineering Teams',
    intro:
      'Help engineers take ownership through mentoring, shared practice and better feedback loops.',
    steps: ['leadership', 'craftsmanship', 'developer-experience'],
  },
  {
    id: 'engineering-in-the-ai-era',
    title: 'Engineering in the AI Era',
    intro:
      'Review a generated change, test its assumptions and decide how the team will own it.',
    steps: ['ai', 'testing', 'leadership'],
  },
];

export function learningPaths(items: Item[]) {
  const ids = new Set<string>();
  const used = new Set<string>();
  return paths.map((path) => {
    if (
      ids.has(path.id) ||
      new Set(path.steps).size !== 3 ||
      path.steps.some((id) => !Object.hasOwn(topics, id))
    )
      throw new Error('Invalid learning path: ' + path.id);
    ids.add(path.id);
    const kinds = new Set<Item['kind']>();
    const picks = path.steps.flatMap((id) => {
      const guide = topicGuide(id, items);
      const candidates = [
        ...guide.start,
        ...guide.groups.flatMap((g) => g.entries),
      ].filter((item) => !used.has(item.path));
      const pick =
        candidates.find((item) => !kinds.has(item.kind)) ?? candidates[0];
      if (!pick) return [];
      used.add(pick.path);
      kinds.add(pick.kind);
      return [{ ...pick, step: id }];
    });
    return { ...path, picks };
  });
}
