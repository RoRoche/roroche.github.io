---
title: 'Generate what can be derived. Document what must be explained.'
short: 'Living documentation'
pillar: 'Automation'
practice:
  [
    'Generate technical documentation from authoritative sources.',
    'Generate diagrams to represent the existing architecture.',
    'Design conceptual diagrams to communicate architectural intentions.',
    'Maintain documentation under version control.',
    'Review documentation alongside implementation changes.',
    'Capture significant architectural decisions through ADRs.',
    'Use executable specifications and business examples as documentation.',
    'Validate links, examples and documentation consistency automatically.',
    'Integrate documentation generation and publication into CI/CD pipelines.',
    'Verify AI-generated explanations against authoritative sources.',
    'Include documentation updates in the Definition of Done.',
  ]
work: ['diagram', 'hex']
reading: ['living', 'markup', 'diagrams', 'api', 'adr', 'model', 'slides']
questions: []
---

Documentation becomes unreliable when it requires engineers to manually maintain information that already exists elsewhere.

I believe that every piece of documentation that can be reliably derived from an authoritative source should be generated automatically.

Class diagrams, dependency graphs, API references, database schemas and quality reports are natural candidates for automation. Generating them directly from their sources helps keep documentation aligned with the software.

Generated diagrams help us understand the architecture as it exists. Manually designed diagrams help us communicate conceptual models, explore alternatives and express the architecture we intend to build.

I embrace the principles of **Living Documentation** and **Docs as Code**. Executable specifications, automated tests, architectural decisions and business examples all contribute to a continuously evolving body of knowledge.

Generative AI introduces new opportunities for creating documentation. However, deterministic generation and AI-generated explanations provide different guarantees of accuracy. Generated explanations require human verification, particularly when they describe intentions, business constraints and design decisions.

Documentation belongs in the **Definition of Done**. Delivering software includes maintaining the knowledge required to understand, operate and evolve it.

**Code reveals what the system does. Documentation should help us understand why.**
