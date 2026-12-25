---
title: 'Tests should earn our confidence.'
short: 'Confidence in tests'
pillar: 'Quality'
practice:
  [
    'Write tests that verify observable behavior.',
    'Use code coverage to identify insufficiently tested areas.',
    'Favor expressive assertions and domain-specific matchers.',
    'Make test failures informative and easy to diagnose.',
    'Complement example-based testing with property-based testing.',
    'Express business invariants as executable properties.',
    'Integrate mutation testing into the development lifecycle.',
    'Investigate surviving mutants and understand their significance.',
    'Combine unit, integration, contract, architecture, end-to-end and visual regression tests.',
    'Eliminate flaky tests and maintain deterministic feedback loops.',
    'Review AI-generated tests independently from the implementation they verify.',
  ]
work: ['mutation', 'assertions', 'matchers', 'quality']
reading: ['angry', 'pit', 'jqwik', 'assertj', 'hamcrest']
questions: []
---

A green test suite tells us that our expectations are satisfied. Code coverage tells us which parts of our software have been exercised. Neither tells us how effectively our tests would detect a defect.

I believe that the quality of our tests deserves the same attention as the quality of our production code.

**Code coverage** helps us identify what we have overlooked. Meaningful assertions, expressive matchers and diagnostic failure messages help us understand what we actually verify.

**Property-based testing** encourages us to think beyond individual examples. By expressing the properties our software must satisfy across a wide range of inputs, we challenge our assumptions and discover edge cases we might never have imagined.

**Mutation testing** challenges the effectiveness of our test suites by deliberately introducing changes into production code. I consider it an essential engineering practice for every software project.

Generative AI makes this discipline even more important. When production code and its tests are generated from the same assumptions, they can reinforce each other’s mistakes and create an illusion of confidence.

Our responsibility is to continuously challenge the evidence upon which we base our confidence.
