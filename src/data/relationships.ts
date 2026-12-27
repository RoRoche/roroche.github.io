import { work } from './manifesto';
import type { Editorial } from './topics';

export const relationships: [string, string][] = [
  [work.hex, work.rules],
  [work.hex, work.config],
  [work.hex, work.diagram],
  [work.hex, 'manifesto/#01-continuous-feedback'],
  [work.hex, 'talks/#elegant-objects'],
  [work.hex, 'talks/#elegant-objects-refactoring'],
  [work.quality, 'talks/#why-quality-makes-you-faster'],
  [
    'case-studies/java-releases-with-rultor/',
    'talks/#nobody-should-release-from-their-laptop',
  ],
  ['case-studies/ci-cd-for-python-data-products/', 'talks/#quality-gates'],
  [work.quality, 'talks/#mutation-testing'],
  [work.quality, 'talks/#quality-gates'],
  [work.quality, work.rules],
  [work.ai, 'manifesto/#09-ownership'],
  [work.ai, 'manifesto/#04-quality'],
  [work.ai, work.rules],
  [work.matchers, 'talks/#beyond-assert-equals'],
  [work.matchers, 'manifesto/#11-developer-experience'],
  [work.diagram, 'manifesto/#02-executable-decisions'],
  ['case-studies/ci-cd-for-python-data-products/', 'manifesto/#07-automation'],
  ['case-studies/ci-cd-for-python-data-products/', 'manifesto/#10-leadership'],
  [
    'case-studies/ci-cd-for-python-data-products/',
    'manifesto/#11-developer-experience',
  ],
  [work.book, 'talks/#code-less-lead-more'],
  [work.book, 'manifesto/#10-leadership'],
  [work.book, 'manifesto/#11-developer-experience'],
  [work.book, 'manifesto/#12-sharing'],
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
