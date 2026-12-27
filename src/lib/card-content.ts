import { cards, topicTaglines } from '../data/cards';
import { guides } from '../data/topic-guides';
import { topics, type Topic } from '../data/topics';
import type { SocialCard } from './social-card';

const microphone =
  'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M8 22h8';
const book = 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14';
const document = 'M5 2h10l4 4v16H5ZM14 2v5h5M8 11h8M8 15h8M8 19h5';
const sections: Record<keyof typeof cards, [string, string]> = {
  home: ['Software engineering', guides.oop.icon],
  'about-this-website': ['Behind the scenes', guides.automation.icon],
  about: ['About', guides.leadership.icon],
  'case-studies': ['Case studies', document],
  'open-source': ['Open source', guides['open-source'].icon],
  eoconfig: ['Open source', guides.oop.icon],
  eorules: ['Open source', guides.architecture.icon],
  kstreamsmatchers: ['Open source', guides.testing.icon],
  'class-diagram-maven-plugin': ['Open source', guides.architecture.icon],
  contact: ['Contact', 'M2 5h20v14H2ZM2 5l10 8L22 5'],
  manifesto: ['Manifesto', document],
  articles: ['Articles', document],
  talks: ['Speaker kit', microphone],
  topics: ['Engineering topics', guides['elegant-objects'].icon],
  books: ['Books', book],
};

export function sectionCard(id: keyof typeof cards): SocialCard {
  const [first, second, subtitle] = cards[id];
  const [section, icon] = sections[id];
  return {
    title: first + '\n' + second,
    subtitle,
    section,
    icon,
    label: id === 'talks' ? 'Speaking' : 'Engineering excellence',
  };
}

export function topicCard(id: Topic, pillar: string): SocialCard {
  return {
    title: topics[id][0],
    label: pillar,
    section: 'Engineering topics',
    icon: guides[id].icon,
    subtitle: topicTaglines[id],
  };
}

export function articleCard(
  title: string,
  category: string,
  topic?: Topic,
): SocialCard {
  return {
    title,
    section: 'Article',
    label: category,
    icon: topic ? guides[topic].icon : document,
  };
}

export function talkCard(
  title: string,
  minutes: number,
  lang: 'en' | 'fr',
): SocialCard {
  // The microphone replaces the decorative emoji, independent of OS emoji fonts.
  const text = title.replace(
    /\s*\p{Extended_Pictographic}(?:\p{Emoji_Modifier}|\u200d|\ufe0f|\p{Extended_Pictographic})*$/u,
    '',
  );
  const section =
    minutes <= 15
      ? 'Lightning talk'
      : lang === 'fr'
        ? 'Conférence'
        : 'Conference talk';
  return {
    title: text,
    section,
    icon: microphone,
    label:
      (lang === 'fr' ? 'Français' : 'English') + '  /  ' + minutes + ' min',
  };
}
