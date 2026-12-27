import { work } from './manifesto';
import type { Editorial } from './topics';

export const relationships: [string, string][] = [
  [work.hex, work.rules],
  [work.hex, work.config],
  [work.hex, 'talks/#elegant-objects'],
  [work.hex, 'talks/#elegant-objects-refactoring'],
  [work.quality, 'talks/#why-quality-makes-you-faster'],
  [
    'case-studies/java-releases-with-rultor/',
    'talks/#nobody-should-release-from-their-laptop',
  ],
  ['case-studies/ci-cd-for-python-data-products/', 'talks/#quality-gates'],
  [work.ai, 'manifesto/#09-ownership'],
  [work.book, 'talks/#code-less-lead-more'],
  [work.diagram, 'manifesto/#01-continuous-feedback'],
];

export const overrides: Record<string, Editorial> = {
  [work.quality]: {
    include: [
      'quality',
      'testing',
      'automation',
      'leadership',
      'mutation-testing',
    ],
  },
  [work.hex]: { include: ['elegant-objects', 'architecture', 'oop'] },
  [work.rules]: {
    include: [
      'elegant-objects',
      'architecture',
      'oop',
      'open-source',
      'developer-experience',
      'ai',
    ],
  },
  [work.config]: { include: ['oop', 'elegant-objects'] },
  [work.matchers]: {
    include: ['testing', 'elegant-objects', 'developer-experience'],
  },
  [work.diagram]: {
    include: ['architecture', 'automation', 'developer-experience'],
  },
  'case-studies/ci-cd-for-python-data-products/': {
    include: [
      'automation',
      'leadership',
      'quality',
      'testing',
      'craftsmanship',
      'developer-experience',
    ],
  },
  'case-studies/java-releases-with-rultor/': {
    include: [
      'automation',
      'architecture',
      'quality',
      'testing',
      'open-source',
    ],
  },
  'manifesto/#08-documentation': { include: ['automation', 'craftsmanship'] },
  'manifesto/#12-sharing': { include: ['leadership', 'craftsmanship'] },
  'talks/#code-less-lead-more': { include: ['leadership'] },
  'talks/#mutation-testing': { include: ['mutation-testing', 'testing'] },
  'talks/#quality-gates': {
    include: ['quality', 'automation', 'developer-experience'],
  },
  'talks/#elegant-objects-refactoring': { include: ['elegant-objects', 'oop'] },
};
