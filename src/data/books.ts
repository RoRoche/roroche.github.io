import cover from '../assets/books/from-code-to-leadership.png';
import type { Topic } from './topics';

export const statuses = {
  writing: 'Writing in progress',
  upcoming: 'Coming soon',
  published: 'Published',
} as const;

interface Book {
  id: string;
  title: string;
  subtitle: string;
  status: keyof typeof statuses;
  language: string;
  cover: ImageMetadata;
  overlayTitle?: boolean;
  question: string;
  description: string;
  motivation: string[];
  audience: [string, string][];
  parts: [string, string][];
  topics:
    | [Topic]
    | [Topic, Topic]
    | [Topic, Topic, Topic]
    | [Topic, Topic, Topic, Topic];
  purchaseUrl?: `https://${string}`;
}

export const books: Book[] = [
  {
    id: 'from-code-to-leadership',
    title: 'From Code to Leadership',
    subtitle:
      'Software Engineering Excellence, Technical Leadership, and Continuous Growth',
    status: 'writing',
    language: 'English',
    cover,
    overlayTitle: true,
    question:
      'How do you grow your impact as an engineer while staying connected to the craft that brought you here?',
    description:
      'A guide to the changing responsibilities of developers, tech leads, software architects and technical managers.',
    motivation: [
      'As a developer, I wanted to know how to write better software. As my responsibilities grew, a different question kept coming up. How could I help other people make good decisions when I wasn’t in the room?',
      'I’m writing this book to pass on what I’ve learned at each step of my career. I want to share the advice I wish I’d had, explain how I formed my convictions about our industry and explore what I think the future of software will ask of us.',
    ],
    audience: [
      [
        'Software developers',
        'Build confidence in a change with tests and continuous delivery.',
      ],
      [
        'Tech leads',
        'Help a team agree on standards and make decisions without relying on authority.',
      ],
      [
        'Software architects',
        'Connect design decisions to the constraints of the system and the people building it.',
      ],
      [
        'Technical managers',
        'Create room for engineers to grow while staying close to the work.',
      ],
    ],
    parts: [
      [
        'Foundations — The Developer Years',
        'Explore how the habits we form while writing, testing and delivering code shape the engineers we become.',
      ],
      [
        'Scaling Up — Becoming a Tech Lead',
        'Move from solving a problem yourself to helping a team understand it and choose a solution together.',
      ],
      [
        'Designing Systems — The Software Architect Role',
        'Learn to explain trade-offs, review architectural decisions and plan how a system can evolve.',
      ],
      [
        'Driving Vision — Technical Management',
        'Set technical direction, develop people and give teams the conditions to improve their own practices.',
      ],
      [
        'Reflections and Future',
        'Revisit the convictions behind these choices and consider how our responsibilities might change as software evolves.',
      ],
    ],
    topics: [
      'leadership',
      'craftsmanship',
      'architecture',
      'developer-experience',
    ],
  },
];
export function bookPath(id: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))
    throw new Error('Invalid book ID: ' + id);
  return 'books/#' + id;
}
