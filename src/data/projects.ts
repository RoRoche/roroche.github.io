export const projects = [
  {
    name: 'eoconfig',
    category: 'Configuration',
    summary: 'Configuration that composes.',
    problem:
      'Configuration reads can spread parsing, defaults and source selection across an application.',
    approach:
      'Small, immutable Java objects provide type-safe access and compose configuration sources through a common interface.',
    tech: ['Java', 'Composition', 'Immutability'],
    examples: ['Compose sources and trace a property', 'Inspect all keys'],
    article: 'hex',
    talk: null,
  },
  {
    name: 'eorules',
    category: 'Architecture as code',
    summary: 'Make design principles executable.',
    problem:
      'Object-oriented design conventions are easy to agree on and hard to enforce consistently in reviews.',
    approach:
      'Custom ArchUnit rules turn Elegant Objects principles into automated checks that run alongside the test suite.',
    tech: ['Java', 'ArchUnit', 'Elegant Objects'],
    examples: [
      'Apply the recommended profile',
      'Baseline existing violations',
      'Suppress a specific rule',
    ],
    article: 'quality',
    talk: 'assertions',
  },
  {
    name: 'kstreamsmatchers',
    category: 'Testing',
    summary: 'Readable tests for stream processing.',
    problem:
      'Kafka Streams assertions can hide the behavior under test behind repetitive verification code.',
    approach:
      'Custom Hamcrest matchers express expectations for Kafka Streams applications with composable assertions.',
    tech: ['Java', 'Kafka Streams', 'Hamcrest'],
    examples: [
      'Check records from a test driver',
      'Check records from a consumer',
    ],
    article: 'quality',
    talk: 'assertions',
  },
  {
    name: 'class-diagram-maven-plugin',
    category: 'Documentation',
    summary: 'Let the code draw the diagram.',
    problem:
      'Hand-maintained class diagrams drift away from the implementation as a codebase evolves.',
    approach:
      'ClassGraph analyzes compiled Java classes and generates configurable PlantUML diagrams within the Maven lifecycle.',
    tech: ['Java', 'Maven', 'ClassGraph', 'PlantUML'],
    examples: [
      'Select packages in pom.xml',
      'Generate PlantUML after compilation',
      'Capture an architecture snapshot',
      'Compare it with a saved baseline',
    ],
    article: 'hex',
    talk: null,
  },
] as const;
