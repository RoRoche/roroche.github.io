import { talks } from './talks';
export const manifesto = {
  title: 'The Engineering Excellence Manifesto',
  version: '1.0',
  published: '2026-12',
  description:
    'Four values and twelve principles that guide how Romain Rochegude designs software, builds quality into delivery, automates work and leads engineering teams.',
};
export const values = {
  Architecture: [
    'Continuous architectural feedback',
    'static design decisions',
  ],
  Quality: ['Sustainable quality', 'short-term velocity'],
  Automation: ['Engineering accountability', 'blind automation'],
  Leadership: ['Collective growth', 'individual heroism'],
} as const;

export const reading: Record<string, [string, string?]> = {
  cleanArchitecture: [
    'Clean Architecture — Robert C. Martin',
    'https://www.informit.com/store/clean-architecture-a-craftsmans-guide-to-software-structure-9780134494272',
  ],
  flow: [
    'Architecture for Flow: Adaptive Systems with Domain-Driven Design, Wardley Mapping, and Team Topologies — Susanne Kaiser',
    'https://www.informit.com/store/architecture-for-flow-adaptive-systems-with-domain-9780137392810',
  ],
  brooks: ['No Silver Bullet — Frederick P. Brooks Jr.'],
  elegant: [
    'Elegant Objects — Yegor Bugayenko',
    'https://www.yegor256.com/books.html',
  ],
  design: ['A Philosophy of Software Design — John Ousterhout'],
  teams: [
    'Team Topologies — Matthew Skelton & Manuel Pais',
    'https://teamtopologies.com/',
  ],
  accelerate: ['Accelerate — Nicole Forsgren, Jez Humble & Gene Kim'],
  dora: [
    'DORA software delivery performance metrics',
    'https://dora.dev/guides/dora-metrics/',
  ],
  angry: [
    'Angry Tests, Volumes 1 & 2 — Yegor Bugayenko',
    'https://www.yegor256.com/angry-tests.html',
  ],
  pit: ['PIT', 'https://pitest.org/'],
  jqwik: ['jqwik', 'https://jqwik.net/'],
  assertj: ['AssertJ', 'https://assertj.github.io/doc/'],
  hamcrest: ['Hamcrest', 'https://hamcrest.org/'],
  cunningham: [
    'The WyCash Portfolio Management System — Ward Cunningham',
    'https://c2.com/doc/oopsla92.html',
  ],
  fowler: [
    'Technical Debt Quadrant — Martin Fowler',
    'https://martinfowler.com/bliki/TechnicalDebtQuadrant.html',
  ],
  toil: [
    'Eliminating Toil — Google SRE',
    'https://sre.google/sre-book/eliminating-toil/',
  ],
  automation: [
    'The Evolution of Automation at Google',
    'https://sre.google/sre-book/automation-at-google/',
  ],
  living: [
    'Living Documentation: Continuous Knowledge Sharing by Design — Cyrille Martraire',
  ],
  markup: ['Markdown and AsciiDoc'],
  diagrams: ['PlantUML and Mermaid'],
  api: ['OpenAPI and AsyncAPI'],
  adr: ['Architecture Decision Records', 'https://adr.github.io/'],
  model: ['C4 Model and Structurizr', 'https://c4model.com/'],
  slides: ['Slidev', 'https://sli.dev/'],
  ahead: [
    'Code Ahead — Yegor Bugayenko',
    'https://www.yegor256.com/books.html',
  ],
  culture: [
    'Culture Code — OCTO Technology',
    'https://publication.octo.com/fr/telechargement-livre-blanc-culture-code',
  ],
  devex: [
    'DevEx: What Actually Drives Productivity — Abi Noda, Margaret-Anne Storey, Nicole Forsgren & Michaela Greiler',
    'https://getdx.com/report/devex-productivity/',
  ],
};
export const work = {
  hex: 'articles/rethinking-hexagonal-architecture-with-elegant-objects/',
  quality: 'articles/why-quality-makes-you-faster/',
  ai: 'articles/ai-is-eating-software-who-will-be-responsible-for-the-code/',
  diagram: 'open-source/class-diagram-maven-plugin/',
  rules: 'open-source/eorules/',
  config: 'open-source/eoconfig/',
  matchers: 'open-source/kstreamsmatchers/',
  articles: 'articles/',
  projects: 'open-source/',
  book: 'books/#from-code-to-leadership',
  teaching: 'talks/',
  mutation: talks.find((t) => t.organizer === 'Clermont’ech')!.officialUrl,
  assertions: talks.find((t) => t.organizer === 'Lava JUG')!.officialUrl,
};
