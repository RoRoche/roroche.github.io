export const topics = {
  architecture: [
    'Software Architecture',
    /\b(architectur\w*|ddd|archunit|class diagrams?|design decisions?)\b/,
  ],
  quality: [
    'Software Quality',
    /\b(quality|qualité|technical debt|sonarqube|linters?)\b/,
  ],
  testing: [
    'Software Testing',
    /\b(tests?|testing|tdd|assertions?|pytest|pitest|junit)\b/,
  ],
  'mutation-testing': [
    'Mutation Testing',
    /\b(mutation testing|mutants?|pitest)\b/,
  ],
  oop: [
    'Object-Oriented Programming',
    /\b(oop|object oriented|encapsulation|polymorphism|immutable objects?)\b/,
  ],
  'elegant-objects': ['Elegant Objects', /\belegant objects\b/],
  automation: [
    'CI/CD & Automation',
    /\b(automat\w*|ci|pipeline[s]?|devops|deployments?|releases?|continuous delivery)\b/,
  ],
  leadership: [
    'Technical Leadership',
    /\b(leadership|leaders?|mentoring|coaching|tech leads?|management|leading teams)\b/,
  ],
  'developer-experience': [
    'Developer Experience',
    /\b(developer experience|dx|devex|friction|feedback loops?|ergonomics)\b/,
  ],
  ai: [
    'Artificial Intelligence',
    /\b(ai|genai|artificial intelligence|llms?|copilot)\b/,
  ],
  'open-source': ['Open Source', /\bopen source\b/],
  craftsmanship: [
    'Software Craftsmanship',
    /\b(craftsmanship|craft|simplicity|refactoring|clean code|maintainability|code ownership|knowledge sharing)\b/,
  ],
} as const;
export type Topic = keyof typeof topics;
export type Editorial = { include?: Topic[]; exclude?: Topic[] };
