import type { Topic } from './topics';

export const cards = {
  'about-this-website': [
    'Engineering',
    'This Website',
    'From a Git commit to GitHub Pages.',
  ],
  'case-studies': [
    'Case Studies',
    'in engineering',
    'Decisions, trade-offs and lessons from practice.',
  ],
  eoconfig: [
    'eoconfig',
    'Configuration',
    'Compose sources and trace every value.',
  ],
  eorules: ['eorules', 'Architecture', 'Make design principles executable.'],
  kstreamsmatchers: [
    'Kafka Streams',
    'matchers',
    'Readable assertions for streaming data.',
  ],
  'class-diagram-maven-plugin': [
    'Class diagram',
    'Maven plugin',
    'Turn compiled classes into PlantUML.',
  ],
  contact: [
    'Let’s start a',
    'conversation.',
    'Speaking, teaching and open source.',
  ],
  manifesto: ['Engineering', 'Excellence', 'A manifesto in twelve principles.'],
  home: ['Building better', 'software.', 'Growing better engineering teams.'],
  about: ['About Romain', 'Rochegude', 'From writing code to leading teams.'],
  articles: [
    'Engineering',
    'articles',
    'Ideas from everyday software practice.',
  ],
  'open-source': [
    'Open source',
    'Java tools',
    'Test better. Make design rules executable.',
  ],
  topics: [
    'Engineering',
    'topics',
    'Explore four pillars of software engineering.',
  ],
  talks: [
    'Sharing',
    'engineering knowledge.',
    'Conference talks, lightning talks and teaching.',
  ],
  books: [
    'Books by',
    'Romain Rochegude',
    'Software engineering and technical leadership.',
  ],
} as const;

export const topicTaglines = {
  architecture: 'Make architecture a continuous practice.',
  oop: 'Start with responsibilities.',
  'elegant-objects': 'Challenge object-oriented habits.',
  quality: 'Build confidence into delivery.',
  testing: 'Test behavior with meaningful assertions.',
  'mutation-testing': 'Challenge the effectiveness of your tests.',
  craftsmanship: 'Make the next change easier.',
  automation: 'Automate the routine. Preserve judgment.',
  'developer-experience': 'Remove friction from everyday work.',
  ai: 'Keep ownership of the code you ship.',
  leadership: 'Help engineers grow into leaders.',
  'open-source': 'Turn engineering convictions into software.',
} satisfies Record<Topic, string>;

export const categoryTopics: Record<string, Topic> = {
  architecture: 'architecture',
  testing: 'testing',
  devops: 'automation',
  leadership: 'leadership',
  'software-engineering': 'craftsmanship',
  ai: 'ai',
};
