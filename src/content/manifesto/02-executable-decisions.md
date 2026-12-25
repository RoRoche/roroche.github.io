---
title: 'Architectural decisions should be executable.'
short: 'Executable decisions'
pillar: 'Architecture'
practice:
  [
    'Document significant architectural decisions through ADRs.',
    'Translate verifiable decisions into executable architectural tests.',
    'Integrate architectural checks into continuous integration pipelines.',
    'Adapt enforcement strategies to the context of each project.',
    'Introduce architectural constraints progressively in existing codebases.',
    'Test architectural rules against both compliant and non-compliant code.',
  ]
work: ['rules', 'diagram', 'hex']
reading: []
questions: []
---

Architectural decisions are often captured in documents, diagrams and conversations. As teams grow and systems evolve, the original intentions can gradually fade away.

I believe that architectural decisions should be translated into executable rules whenever possible. **Architecture as Code** makes design intentions explicit, verifiable and accessible to every engineer.

Architecture Decision Records (ADRs) preserve the context and reasoning behind a decision. Architectural tests help ensure that its implementation remains consistent over time.

Teams should decide how to enforce these rules according to their criticality, the maturity of the project and the cost of violations.

Architectural rules deserve the same level of scrutiny as the code they protect. They should be tested, reviewed and continuously improved.
