import { test, expect } from '@playwright/test';
import { renderCard } from '../../src/lib/social-card';
import {
  articleCard,
  sectionCard,
  talkCard,
  topicCard,
} from '../../src/lib/card-content';
import decks from '../../src/data/decks.json' with { type: 'json' };

test('social card visuals', async () => {
  const deck = decks.find((d) => d.id === 'remove-friction-not-developers')!;
  for (const [name, card] of Object.entries({
    topic: topicCard('mutation-testing', 'Quality'),
    article: articleCard(
      'Testing List<T> & Map<K, V> in Java',
      'Testing',
      'testing',
    ),
    speaking: sectionCard('talks'),
    french: talkCard(deck.fr.title, deck.minutes, 'fr'),
  })) {
    expect(await renderCard(card, 'roroche.github.io')).toMatchSnapshot(
      name + '.png',
      { maxDiffPixelRatio: 0.001 },
    );
  }
});
