---
title: 'Technical debt should be visible, intentional and managed.'
short: 'Technical debt'
pillar: 'Quality'
practice:
  [
    'Make technical debt visible to technical and business stakeholders.',
    'Document intentional compromises and their rationale.',
    'Apply the Boy Scout Rule to everyday development.',
    'Integrate refactoring into the Definition of Done.',
    'Prioritize debt reduction according to risk and expected value.',
    'Adopt a Clean as You Code approach to prevent new quality issues.',
    'Enforce automated quality gates on new and modified code.',
    'Regularly reassess existing debt during architectural reviews.',
    'Evaluate AI-generated code against its long-term cost of ownership.',
    'Communicate technical risks in terms of business consequences.',
  ]
work: ['quality', 'rules', 'diagram', 'book']
reading: ['cunningham', 'fowler']
questions: []
---

Software engineering involves trade-offs. Delivery deadlines, incomplete knowledge and changing requirements sometimes lead us to accept solutions that we know will require further improvement.

Ward Cunningham’s original metaphor of technical debt reminds us that borrowing can accelerate progress, provided we understand the cost of repayment. Martin Fowler’s **Technical Debt Quadrant** further distinguishes deliberate and inadvertent debt, as well as prudent and reckless decisions.

I believe that accepting technical debt can be a legitimate engineering decision, provided its consequences are understood, communicated and regularly reassessed.

**Continuous refactoring** should be part of everyday development. Larger investments in debt reduction should be prioritized according to their risks, their impact on delivery and their expected benefits.

The **Boy Scout Rule** is a principle I teach both to my students at ISIMA and to technical leaders during training sessions. Leaving the code better than we found it turns continuous improvement into a shared engineering habit.

Generative AI makes this responsibility even more important. Reducing the cost of producing code can increase the amount of software we are responsible for understanding, maintaining and evolving.

Technical leaders are accountable for making technical debt understandable. Management shares responsibility for creating the conditions under which teams can address it.

**Every shortcut has a cost. We should understand who will pay it, when and why.**
