---
title: 'Simplicity is an engineering responsibility.'
short: 'Simplicity'
pillar: 'Architecture'
practice:
  [
    'Apply KISS and YAGNI when making design decisions.',
    'Prefer composition over inheritance.',
    'Favor immutability and strong encapsulation.',
    'Design for low coupling and high cohesion.',
    'Challenge abstractions that anticipate hypothetical requirements.',
    'Evaluate dependencies against their long-term maintenance cost.',
    'Consider cognitive load during code and architecture reviews.',
    'Question the necessity of AI-generated code before accepting it.',
    'Recognize code deletion as a valuable engineering contribution.',
  ]
work: ['hex', 'config', 'rules']
reading: ['brooks', 'elegant', 'design', 'cleanArchitecture', 'teams']
questions: []
---

Every abstraction, dependency, framework and architectural layer introduces a cost. Someone will eventually have to understand it, maintain it and explain it to others.

As Fred Brooks described in _No Silver Bullet_, software engineering involves both essential and accidental complexity. I believe our responsibility as engineers is to understand the former and relentlessly reduce the latter.

Simplicity starts with thoughtful design. Encapsulation, immutability, composition and cohesive objects help us build systems that are easier to reason about. Approaches such as **Elegant Objects** have influenced the way I explore these ideas.

Every unnecessary abstraction adds to the cognitive load of the engineers working on a system. Our design decisions shape their daily experience and their ability to deliver changes with confidence.

As generative AI makes producing code increasingly effortless, our ability to question its necessity becomes even more valuable.

**The ability to remove complexity is as important as the ability to write code.**
