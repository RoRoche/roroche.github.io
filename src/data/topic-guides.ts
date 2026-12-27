import type { Topic } from './topics';

export const pillars = {
  Architecture: ['architecture', 'oop', 'elegant-objects'],
  Quality: ['quality', 'testing', 'mutation-testing', 'craftsmanship'],
  Automation: ['automation', 'developer-experience', 'ai'],
  Leadership: ['leadership', 'open-source'],
} satisfies Record<string, Topic[]>;

interface Guide {
  seo: { description: string; definition: string };
  perspective?: {
    headline: string;
    paragraphs: string[];
    convictions: [string, string, string];
    referencesHeading?: string;
    references?: { title: string; url: string; authors?: string }[];
  };
  description: string;
  icon: string;
  start?: string[];
  related?: Topic[];
}
export const guides: Record<Topic, Guide> = {
  architecture: {
    seo: {
      description:
        'Explore my approach to software architecture through hexagonal architecture, executable design rules and continuous architecture review.',
      definition:
        'Software architecture defines the boundaries, relationships and decisions that shape how a system evolves.',
    },
    perspective: {
      headline: 'Architecture is a continuous engineering activity.',
      paragraphs: [
        'A pull request adds a database client to a pricing rule. The tests pass. Can we still calculate a price without starting a database?',
        'As an architect, I stay close to the code to help the team weigh the cost of that dependency. I draw on Hexagonal Architecture, Clean Architecture and Domain-Driven Design when they clarify a boundary. Elegant Objects makes me question whether the objects inside that boundary actually own their behavior.',
        'In Continuous Architecture Review, I compare diagrams generated from the code. An Architecture Decision Record explains why a boundary matters. An ArchUnit test can turn that decision into an architectural fitness function by flagging the new dependency.',
        'AI-generated code can spread a misplaced dependency across many files before anyone notices. Automated checks catch the repetition. The team decides whether the rule still serves the design.',
      ],
      convictions: [
        'Architecture should evolve with the software.',
        'Architectural decisions should be executable whenever possible.',
        'Architectural ownership should be shared across the team.',
      ],
    },
    description:
      'Review dependencies, record design decisions and spot structural changes in a pull request.',
    icon: 'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4H6v4m6-4h6v4',
    start: [
      'manifesto/#01-continuous-feedback',
      'open-source/class-diagram-maven-plugin/',
    ],
  },
  oop: {
    seo: {
      description:
        'See how I assign responsibilities to Java objects, model business rules and use composition to keep changes local.',
      definition:
        'Object-oriented programming models a system as collaborating objects that own state and behavior.',
    },
    perspective: {
      headline: 'Object-oriented programming begins with responsibility.',
      paragraphs: [
        'If a shopping cart exposes a mutable list of items, who keeps its total correct?',
        'I used to take getters, setters and stateless services for granted in Java. Following framework conventions, I put business rules in services and left the cart with private fields and public accessors. I had an anemic domain model.',
        'Today I tell the cart to add an item and ask it for the total. The cart protects its invariants. Callers never reach through it to edit a collection. That’s how I apply Tell, Don’t Ask and the Law of Demeter.',
        'I compose small, cohesive objects around immutable values. At checkout, the cart accepts a payment interface. Dependency inversion and polymorphism let me switch providers without changing the cart.',
        'Reading Yegor Bugayenko’s Elegant Objects changed the first question I ask in a code review. Which object owns this decision?',
      ],
      convictions: [
        'Objects should encapsulate behavior and protect their invariants.',
        'Composition should be preferred over inheritance.',
        'Immutability should be the default.',
      ],
    },
    description:
      'Explore how objects share responsibilities through encapsulation, composition and small interfaces.',
    icon: 'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',
    start: ['open-source/eoconfig/'],
  },
  'elegant-objects': {
    seo: {
      description:
        'Follow my experiments with Elegant Objects in Java, from refactoring procedural code to checking design conventions with ArchUnit.',
      definition:
        'Elegant Objects is a design approach centered on small, immutable objects that encapsulate behavior.',
    },
    perspective: {
      headline: 'What if our object-oriented certainties were merely habits?',
      paragraphs: [
        'An Order exposes its data through getters. An OrderService applies discounts and calculates the total. What happens if we give that responsibility back to the order?',
        'Yegor Bugayenko’s Elegant Objects made me revisit my interpretation of SOLID. I question getters and setters, mutable objects, implementation inheritance and stateless services that separate data from behavior. I also look for decisions hidden in static utility methods, constructor logic and null checks.',
        'I put these ideas into practice on a production Java 8 project, managing access rights for groups of objects in a modeling system. In my talks and training sessions, I use live refactoring to show where a design improves and where a rule deserves scrutiny.',
        'I explore composition and immutability in eoconfig, automate design checks with ArchUnit in eorules, and compose expressive test matchers in kstreamsmatchers.',
      ],
      convictions: [
        'Objects should be small, cohesive and immutable.',
        'Behavior belongs where the decisions are made.',
        'Design principles should be challenged through practice.',
      ],
      referencesHeading: 'Books by Yegor Bugayenko',
      references: [
        {
          title: 'Elegant Objects, Volumes 1 & 2',
          url: 'https://www.yegor256.com/elegant-objects.html',
        },
        {
          title: 'Code Ahead',
          url: 'https://www.yegor256.com/code-ahead.html',
        },
        {
          title: 'Angry Tests, Volumes 1 & 2',
          url: 'https://www.yegor256.com/angry-tests.html',
        },
      ],
    },
    description:
      'Follow a refactoring from a procedural class to collaborating objects, then enforce the design with ArchUnit.',
    icon: 'M3 3h8v8H3zM13 13h8v8h-8zM15 7h5m-2.5-2.5v5M4 17h5',
    start: [
      'talks/#elegant-objects',
      'talks/#elegant-objects-refactoring',
      'open-source/eorules/',
    ],
  },
  quality: {
    seo: {
      description:
        'Explore how I build software quality into delivery through peer review, automated checks and feedback from engineering teams.',
      definition:
        'Software quality describes how well software meets user needs and can be maintained as those needs change.',
    },
    perspective: {
      headline: 'Sustainable speed comes from quality.',
      paragraphs: [
        'When deadlines become challenging, negotiate scope before compromising quality.',
        'A shortcut can cost the team days of rework, interruptions and maintenance. I shift quality left by bringing developers, architects, testers and product owners together to clarify acceptance criteria. Managers make room for that conversation and for paying down technical debt.',
        'I use test-driven development to clarify behavior, property-based testing to explore edge cases and mutation testing to challenge the tests. In continuous integration, static analysis and automated quality gates complement peer review and Continuous Architecture Review.',
        'I spent a year helping five data engineers automate delivery for Python data products. Unit tests ran faster, deployments became automatic and the tech leads kept improving the pipeline after handover.',
        'I read technical indicators alongside DORA metrics and ask developers where they lose time. A green pipeline alone can’t answer that question.',
      ],
      convictions: [
        'Quality should be built into every stage of software development.',
        'Quality is a shared responsibility.',
        'Metrics should inform engineering decisions, never replace judgment.',
      ],
      references: [
        {
          title: 'Accelerate',
          authors: 'Nicole Forsgren, Jez Humble & Gene Kim',
          url: 'https://itrevolution.com/product/accelerate/',
        },
        {
          title: 'Continuous Delivery',
          authors: 'Jez Humble & David Farley',
          url: 'https://www.informit.com/store/continuous-delivery-reliable-software-releases-through-build-9780321601919',
        },
        {
          title: 'Angry Tests, Volumes 1 & 2',
          authors: 'Yegor Bugayenko',
          url: 'https://www.yegor256.com/angry-tests.html',
        },
      ],
    },
    description:
      'Choose checks that expose defects early and help a team deliver changes with confidence.',
    icon: 'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 11l3 3 5-6',
    start: [
      'manifesto/#04-quality',
      'talks/#why-quality-makes-you-faster',
      'case-studies/ci-cd-for-python-data-products/',
    ],
  },
  testing: {
    seo: {
      description:
        'Discover how I design tests around observable behavior, choose useful assertions and use test failures to guide software design.',
      definition:
        'Software testing evaluates a system’s behavior against expectations to reveal defects and inform decisions.',
    },
    perspective: {
      headline:
        'The quality of your tests determines the confidence you deserve.',
      paragraphs: [
        'Shipping is free from €50. A test passes for a €60 order. Would it catch a change from “at least €50” to “more than €50”?',
        'I use behavior-driven development to agree on examples with the team. I favor test-driven development when it helps me shape a design. With legacy code, I often start with characterization tests to capture existing behavior.',
        'I review tests as carefully as production code. Expressive assertions and custom matchers should explain failures. I investigate flaky tests and question designs that need a mock for every interaction. Integration and contract tests check how components work together.',
        'When AI generates both code and tests, the same mistaken assumption can survive in both. Property-based testing can uncover overlooked inputs. Mutation testing tells me whether the suite notices when I change that €50 boundary.',
      ],
      convictions: [
        'Test code deserves the same engineering discipline as production code.',
        'Tests should describe behavior and communicate intent.',
        'The effectiveness of a test suite must itself be tested.',
      ],
      references: [
        {
          title: 'Angry Tests, Volumes 1 & 2',
          authors: 'Yegor Bugayenko',
          url: 'https://www.yegor256.com/angry-tests.html',
        },
        {
          title: 'Test Driven Development: By Example',
          authors: 'Kent Beck',
          url: 'https://www.informit.com/store/test-driven-development-by-example-9780321146533',
        },
        {
          title: 'Growing Object-Oriented Software, Guided by Tests',
          authors: 'Steve Freeman & Nat Pryce',
          url: 'https://www.informit.com/store/growing-object-oriented-software-guided-by-tests-9780321503626',
        },
        {
          title: 'Working Effectively with Legacy Code',
          authors: 'Michael Feathers',
          url: 'https://www.informit.com/store/working-effectively-with-legacy-code-9780132931779',
        },
      ],
    },
    description:
      'Design tests that explain behavior, cover edge cases and make failures easier to diagnose.',
    icon: 'M9 3h6M10 3v7L4 20q0 1 1 1h14q1 0 1-1L14 10V3M8 14h8',
    start: ['manifesto/#05-testing', 'talks/#beyond-assert-equals'],
  },
  'mutation-testing': {
    seo: {
      description:
        'Discover how I use PIT and Stryker to challenge test effectiveness, investigate surviving mutants and improve software quality.',
      definition:
        'Mutation testing introduces small changes into production code to check whether the test suite detects them.',
    },
    perspective: {
      headline:
        'Code coverage tells you what you executed. Mutation testing tells you what you verified.',
      paragraphs: [
        'Every software project deserves a test suite whose effectiveness has been challenged.',
        'Imagine changing a free shipping threshold from “at least €50” to “more than €50”. Tests for €49 and €51 orders still pass. Only the €50 order exposes the difference.',
        'When a mutant survives, I check whether it changes observable behavior. An equivalent mutant needs no extra test. In my talk, I share how a survivor revealed a weakness in a test harness despite high coverage.',
        'I use PIT (PITEST) for Java and Stryker for JavaScript, including on this site. In CI, I prioritize changed code, parallelize runs and schedule full analyses periodically. I review survivors with the team and introduce quality thresholds gradually.',
        'As AI makes generating tests easier, challenging their effectiveness becomes even more important.',
      ],
      convictions: [
        'Code coverage alone cannot establish confidence.',
        'A surviving mutant deserves investigation.',
        'Mutation testing should improve engineering decisions, not encourage score chasing.',
      ],
      referencesHeading: 'Reading and documentation',
      references: [
        {
          title: 'Angry Tests, Volumes 1 & 2',
          authors: 'Yegor Bugayenko',
          url: 'https://www.yegor256.com/angry-tests.html',
        },
        {
          title: 'PIT (PITEST) for Java',
          url: 'https://pitest.org/quickstart/',
        },
        {
          title: 'Stryker for JavaScript and TypeScript',
          url: 'https://stryker-mutator.io/docs/stryker-js/introduction/',
        },
      ],
    },
    description:
      'Change production code on purpose to find defects that survive a passing test suite.',
    icon: 'M5 3c0 10 14 8 14 18M19 3c0 10-14 8-14 18M6 6h12M6 18h12',
    start: ['manifesto/#05-testing', 'talks/#mutation-testing'],
    related: ['testing', 'quality', 'automation'],
  },
  craftsmanship: {
    seo: {
      description:
        'See how I use code reviews, pairing, incremental refactoring and mentoring to make software easier for the next developer to change.',
      definition:
        'Software craftsmanship is the practice of improving software and engineering skills through deliberate practice and shared learning.',
    },
    perspective: {
      headline:
        'Writing software is a craft. Mastering it is a lifelong commitment.',
      paragraphs: [
        'Every line of code is a responsibility towards the next developer. In a code review, I like to ask a simple question. If this business rule changed tomorrow, where would you make the change?',
        'If we have to trace the same rule through three methods, we can pair up and refactor it one small step at a time. Sometimes a better name is enough. Sometimes a colleague spots a simpler design I missed.',
        'Teaching at ISIMA and mentoring tech leads give me opportunities to question my own habits. A coding kata lets us try two solutions to the same problem. A community of practice gives us a place to discuss which lessons carry over to production.',
        'I saw what that transfer of knowledge can achieve when I helped five data engineers automate delivery for their Python data products. After I handed over the pipelines, the tech leads kept improving them on their own.',
        'Craftsmanship requires judgment. Knowing when to improve, when to simplify and when to stop is part of the craft.',
        'AI can generate code. Craftsmanship remains a human responsibility.',
      ],
      convictions: [
        'Good code respects the next developer.',
        'Technical excellence requires deliberate practice.',
        'Knowledge grows when it is shared.',
      ],
      referencesHeading: 'Manifestos and books',
      references: [
        {
          title: 'Manifesto for Software Craftsmanship',
          url: 'https://manifesto.softwarecraftsmanship.org/',
        },
        {
          title: 'Manifesto for Agile Software Development',
          url: 'https://agilemanifesto.org/',
        },
        {
          title: 'The Pragmatic Programmer',
          authors: 'Andrew Hunt and David Thomas',
          url: 'https://pragprog.com/titles/tpp20/the-pragmatic-programmer-20th-anniversary-edition/',
        },
        {
          title: 'Clean Code',
          authors: 'Robert C. Martin',
          url: 'https://www.informit.com/store/clean-code-a-handbook-of-agile-software-craftsmanship-9780132350884',
        },
        {
          title: 'Elegant Objects, Volumes 1 & 2',
          authors: 'Yegor Bugayenko',
          url: 'https://www.yegor256.com/elegant-objects.html',
        },
        {
          title: 'Code Ahead',
          authors: 'Yegor Bugayenko',
          url: 'https://www.yegor256.com/code-ahead.html',
        },
      ],
    },
    description:
      'Practice incremental refactoring, simplify code and share design knowledge across a team.',
    icon: 'M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4M4 16l4 4',
    start: [
      'manifesto/#03-simplicity',
      'case-studies/ci-cd-for-python-data-products/',
    ],
  },
  automation: {
    seo: {
      description:
        'Explore how I automate Java releases with Rultor and help data engineers build repeatable delivery pipelines with GitLab CI.',
      definition:
        'Continuous integration and continuous delivery automate the work of integrating, verifying and preparing software changes for release.',
    },
    related: ['quality', 'testing', 'mutation-testing', 'developer-experience'],
    perspective: {
      headline: 'Automation is an engineering responsibility.',
      paragraphs: [
        'Could a teammate reproduce my last release with my laptop switched off? For my Java libraries, I authorize a release and Rultor runs Maven in Docker. Anyone on the team can trace the release back to the code and the commands that produced it.',
        'Automating a broken process only makes it fail faster. When I helped five data engineers move from manual deployments to GitLab CI, we made unit tests faster and introduced quality gates gradually. The tech leads took ownership of the pipelines and kept improving them.',
        'On this site, Renovate proposes dependency updates. GitHub Actions runs tests and checks visual changes before deployment. I can run the same checks locally. I also look for everyday tasks worth scripting, such as generating documentation from source code.',
        'A flaky test costs everyone time on every rerun. When a pipeline becomes hard to diagnose, I simplify the steps and make failures reproducible. Continuous integration and continuous delivery depend on feedback the team can trust.',
        'AI can suggest a fix for a failing build. I want a deterministic check that reproduces the failure and verifies the fix. The team still decides whether the change is safe to deploy.',
        'Automate the routine. Preserve human judgment.',
      ],
      convictions: [
        'Anything worth repeating deserves to be automated.',
        'A delivery pipeline is production software.',
        'Automation must preserve engineering accountability.',
      ],
      referencesHeading: 'Books and further reading',
      references: [
        {
          title: 'Accelerate',
          authors: 'Nicole Forsgren, Jez Humble & Gene Kim',
          url: 'https://itrevolution.com/product/accelerate/',
        },
        {
          title: 'Continuous Delivery',
          authors: 'Jez Humble & David Farley',
          url: 'https://www.informit.com/store/continuous-delivery-reliable-software-releases-through-build-9780321601919',
        },
        {
          title: 'The DevOps Handbook',
          authors: 'Gene Kim et al.',
          url: 'https://itrevolution.com/product/the-devops-handbook-second-edition/',
        },
        {
          title: 'The Phoenix Project',
          authors: 'Gene Kim, Kevin Behr & George Spafford',
          url: 'https://itrevolution.com/product/the-phoenix-project/',
        },
        {
          title: 'The Evolution of Automation at Google',
          authors: 'Google SRE',
          url: 'https://sre.google/sre-book/automation-at-google/',
        },
        {
          title: 'Code Ahead',
          authors: 'Yegor Bugayenko',
          url: 'https://www.yegor256.com/code-ahead.html',
        },
      ],
    },
    description:
      'Move builds, tests and releases into repeatable pipelines that teams can maintain together.',
    icon: 'M2 9h6v6H2zM16 9h6v6h-6zM8 12h8M11 3l3 3-3 3M5 9V6h9M19 15v4H7m3-3-3 3 3 3',
    start: [
      'manifesto/#07-automation',
      'case-studies/java-releases-with-rultor/',
      'case-studies/ci-cd-for-python-data-products/',
    ],
  },
  'developer-experience': {
    seo: {
      description:
        'Learn how I find and reduce friction in everyday engineering work, from the first local build to feedback on a pull request.',
      definition:
        'Developer experience describes how tools, processes and working conditions affect the people who build software.',
    },
    related: ['automation', 'craftsmanship', 'leadership', 'testing'],
    perspective: {
      headline: 'Small frictions become expensive at scale.',
      paragraphs: [
        'Two minutes lost ten times a day across a team of ten developers add up to more than three hours every day. Which two minutes would your team like to get back?',
        'I start with a new teammate’s first build. Where did the onboarding guide go out of date? Who knows the missing command? Later, I look for slow builds and tests, silent CI pipelines, awkward APIs and the same comment turning up in every code review.',
        'My approach has five steps. Observe where people get stuck. Understand why it keeps happening. Improve one thing. Measure the effect with the people who use it. Share what worked so others can try it.',
        'In my Java projects, kstreamsmatchers makes assertions easier to read. The class-diagram-maven-plugin generates diagrams from the code. With eorules, I can turn a recurring architecture review comment into an executable rule.',
        'When I worked with five data engineers, we shortened unit test runs. Faster feedback matters, but I also want to know whether a developer can understand a failure and act on it without asking for help.',
        'I track build duration, CI feedback time and the time it takes a newcomer to get a first successful build and make a first contribution. I ask developers about satisfaction and cognitive load. What did they have to keep in their heads just to get a change through?',
        'Some difficulties are essential to understanding a problem. Others simply waste our time. Learning to distinguish them is part of engineering.',
      ],
      convictions: [
        'Developer experience is an engineering responsibility.',
        'Small improvements compound over time.',
        'Developers should help shape the tools and processes they use.',
      ],
      references: [
        {
          title: 'Accelerate',
          authors: 'Nicole Forsgren, Jez Humble & Gene Kim',
          url: 'https://itrevolution.com/product/accelerate/',
        },
        {
          title: 'Team Topologies',
          authors: 'Matthew Skelton & Manuel Pais',
          url: 'https://teamtopologies.com/',
        },
        {
          title: 'The Pragmatic Programmer',
          authors: 'Andrew Hunt & David Thomas',
          url: 'https://pragprog.com/titles/tpp20/the-pragmatic-programmer-20th-anniversary-edition/',
        },
        {
          title: 'Culture Code',
          authors: 'OCTO Technology',
          url: 'https://publication.octo.com/fr/telechargement-livre-blanc-culture-code',
        },
      ],
    },
    description:
      'Find friction in everyday engineering work, from slow builds to confusing error messages.',
    icon: 'M3 4h18v16H3zM7 9l3 3-3 3M13 15h4',
    start: [
      'manifesto/#11-developer-experience',
      'talks/#remove-friction-not-developers',
      'case-studies/ci-cd-for-python-data-products/',
    ],
  },
  ai: {
    seo: {
      description:
        'Explore how I review AI-generated code, test assumptions independently and help engineers retain ownership of the software they deliver.',
      definition:
        'Artificial intelligence in software engineering uses models to assist with tasks such as design, code generation, testing and review.',
    },
    related: ['quality', 'testing', 'automation', 'leadership'],
    perspective: {
      headline:
        'AI changes how we write software. It raises the bar for engineering excellence.',
      paragraphs: [
        'Could I explain this change to a teammate tomorrow, debug it during an incident and adapt it when the requirements change? Those are the questions I ask before accepting AI-generated code.',
        'I use AI to explore architectural options, write and refactor code, generate tests, review changes and draft technical documentation. It also helps me prepare talks and training sessions. How much time I save depends on how easily I can verify the result.',
        'On this site, I keep engineering instructions under version control. Automated checks catch accessibility issues and visual regressions. I still review every change, including the screenshots that will become the new baseline.',
        'If the same assumption shapes both the code and its tests, they can agree and still be wrong. I derive test cases independently from the requirements and use mutation testing to challenge the assertions. With eorules, I can also make architectural constraints executable.',
        'Before sharing context, I check for sensitive data and proprietary code. Before merging, I verify proposed dependencies and APIs and review security checks.',
        'A team can accumulate cognitive debt even when its technical debt appears under control. When mentoring junior developers, I encourage them to predict what the code will do, challenge the explanation and debug it themselves. The goal is to leave the next person able to reason about the system.',
      ],
      convictions: [
        'Code ownership cannot be delegated to AI.',
        'Never ship code you cannot explain.',
        'The faster we generate code, the more rigorously we must challenge it.',
      ],
    },
    description:
      'Decide what to delegate to AI and how to review, test and take responsibility for generated code.',
    icon: 'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5zM19 2v5m-2.5-2.5h5',
    start: [
      'articles/ai-is-eating-software-who-will-be-responsible-for-the-code/',
      'manifesto/#09-ownership',
      'open-source/eorules/',
    ],
  },
  leadership: {
    seo: {
      description:
        'Explore my approach to technical leadership, mentoring, engineering autonomy and developing the next generation of technical leaders.',
      definition:
        'Technical leadership helps engineers make sound technical decisions and develop the skills to take ownership of their work.',
    },
    related: ['architecture', 'craftsmanship', 'developer-experience', 'ai'],
    perspective: {
      headline:
        'Your impact as a technical leader extends beyond the code you write.',
      paragraphs: [
        'As I moved from development into software architecture and technical management, I had to learn when to leave the keyboard to someone else. Every problem I systematically solve for my team may become a missed opportunity for someone else to grow.',
        'Staying close to the code helps me understand the challenges engineers face. I try to lead by example where one contribution can help several people, whether that means pairing on a difficult test or making an architectural trade-off explicit.',
        'Teaching at ISIMA reminds me to adapt my guidance. One student may need a worked example. Another may just need time to explore a solution and enough trust to question mine. I bring the same approach to coaching and mentoring engineers.',
        'When every decision needs my approval, I look for context I have kept to myself. Sharing the constraints, agreeing on who can decide and making it safe to disagree help a team take collective ownership. Repeated last-minute rescues are a warning that too much depends on one person.',
        'Writing From Code to Leadership makes me examine how I judge my own progress. Who can make a hard decision in my absence? Who is now mentoring a colleague? Can the team keep delivering quality work at a sustainable pace?',
        'As AI changes how software is produced, technical leaders must protect the team’s ability to understand, challenge and own what it delivers.',
        'Great technical leaders make themselves less indispensable.',
        'If I left the team tomorrow, what would continue to work, what would stop working, and who would be ready to take over?',
      ],
      convictions: [
        'Technical leadership is about multiplying engineering capabilities.',
        'Delegation requires transferring context, responsibility and decision-making authority.',
        'Great leaders develop future leaders.',
      ],
      references: [
        {
          title: 'Culture Code',
          authors: 'OCTO Technology',
          url: 'https://publication.octo.com/fr/telechargement-livre-blanc-culture-code',
        },
        {
          title: 'Code Ahead',
          authors: 'Yegor Bugayenko',
          url: 'https://www.yegor256.com/code-ahead.html',
        },
      ],
    },
    description:
      'Explore the shift from writing code to coaching engineers and helping teams own their decisions.',
    icon: 'M9 8a3 3 0 1 0 6 0 3 3 0 1 0-6 0M5 21v-2a7 6 0 0 1 14 0v2M4 6v6m-3-3h6',
    start: [
      'manifesto/#10-leadership',
      'talks/#code-less-lead-more',
      'books/#from-code-to-leadership',
    ],
  },
  'open-source': {
    seo: {
      description:
        'Explore the problems behind my four open source Java libraries and how I test, document and release them for other developers.',
      definition:
        'Open source software is distributed under licenses that allow people to use, study, modify and share the source code.',
    },
    related: [
      'elegant-objects',
      'craftsmanship',
      'automation',
      'developer-experience',
    ],
    perspective: {
      headline:
        'Open source is an opportunity to turn engineering convictions into working software.',
      paragraphs: [
        'My projects often start with a problem I encounter at work. Can I make a Kafka Streams test read like the behavior it describes? Can a team see how a change affects its architecture during code review?',
        'One idea I took from Angry Tests is that a small library can remove a recurring source of friction. With kstreamsmatchers, I can express what I expect from a stream of records without repeating the same verification code in every test. The class-diagram-maven-plugin compares a generated diagram with a saved baseline, making Continuous Architecture Review part of the build.',
        'Publishing a library also gives me a way to test a design idea. In eoconfig, small immutable objects compose configuration sources. In eorules, ArchUnit checks make object-oriented design conventions executable.',
        'I want developers to be able to try a library from a working example and upgrade it with confidence. I aim for backward compatibility, use semantic versioning to communicate changes and automate Java releases with Rultor. My quality gates include automated tests, mutation testing and checks for vulnerable dependencies.',
        'A single developer solving a real problem with one of my libraries can be more rewarding than a hundred stars. If you try one, tell me what worked and where you got stuck. You can report an issue, suggest an improvement, clarify the documentation, challenge a design decision or submit a pull request.',
        'Open source is how I learn, experiment and give back. I have built much of my career using software generously shared by others. Publishing my own work is one way of returning that generosity.',
      ],
      convictions: [
        'Open source is a powerful way to learn and share knowledge.',
        'A library should solve a well-defined problem.',
        'Publishing software creates a responsibility towards its users.',
      ],
      references: [
        {
          title: 'Elegant Objects, Volumes 1 & 2',
          authors: 'Yegor Bugayenko',
          url: 'https://www.yegor256.com/elegant-objects.html',
        },
        {
          title: 'Code Ahead',
          authors: 'Yegor Bugayenko',
          url: 'https://www.yegor256.com/code-ahead.html',
        },
        {
          title: 'Angry Tests, Volumes 1 & 2',
          authors: 'Yegor Bugayenko',
          url: 'https://www.yegor256.com/angry-tests.html',
        },
        {
          title: 'Open Source Guides',
          authors: 'GitHub',
          url: 'https://opensource.guide/',
        },
      ],
    },
    description:
      'Explore Java libraries and the work behind maintaining, documenting and releasing them.',
    icon: 'M7 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M7 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0M5 7v10M19 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 9q0 6-12 6',
    start: ['open-source/eoconfig/', 'open-source/eorules/'],
  },
};
