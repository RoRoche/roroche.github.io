import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { cards, categoryTopics } from '../../data/cards';
import { categories, labels } from '../../data/site';
import decks from '../../data/decks.json';
import { pillars } from '../../data/topic-guides';
import {
  articleCard,
  sectionCard,
  talkCard,
  topicCard,
} from '../../lib/card-content';
import { catalog } from '../../lib/content-catalog';
import { renderCard, type SocialCard } from '../../lib/social-card';

export async function getStaticPaths() {
  const entries = new Map<string, SocialCard>();
  function add(id: string, card: SocialCard) {
    if (!/^[a-z0-9-]+$/.test(id) || entries.has(id))
      throw new Error('Invalid or duplicate social card: ' + id);
    entries.set(id, card);
  }
  for (const key of Object.keys(cards) as (keyof typeof cards)[])
    add(key, sectionCard(key));
  for (const { id, data } of await getCollection(
    'caseStudies',
    ({ data }) => !data.draft,
  )) {
    const [first, second, subtitle] = data.card;
    add(id, {
      ...sectionCard('case-studies'),
      section: 'Case study',
      title: first + '\n' + second,
      subtitle,
    });
  }
  for (const [pillar, ids] of Object.entries(pillars)) {
    for (const id of ids) add('topic-' + id, topicCard(id, pillar));
  }
  for (const category of categories) {
    add('category-' + category, {
      ...articleCard(
        labels[category] + ' articles',
        'Engineering',
        categoryTopics[category],
      ),
      section: 'Articles',
    });
  }
  const { items } = await catalog();
  const primary = new Map(
    items
      .filter((i) => i.kind === 'Articles')
      .map((i) => [i.path, i.topics[0]]),
  );
  for (const { id, data } of await getCollection(
    'articles',
    ({ data }) => !data.draft,
  )) {
    add(
      'article-' + id,
      articleCard(
        data.title,
        labels[data.category],
        primary.get('articles/' + id + '/') ?? categoryTopics[data.category],
      ),
    );
  }
  for (const deck of decks) {
    for (const lang of ['en', 'fr'] as const)
      add(
        'talk-' + deck.id + '-' + lang,
        talkCard(deck[lang].title, deck.minutes, lang),
      );
  }
  return Array.from(entries, ([section, card]) => ({
    params: { section },
    props: { card },
  }));
}

export const GET: APIRoute = async ({ props, site }) => {
  const png = await renderCard(props.card, site!.host);
  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/png' },
  });
};
