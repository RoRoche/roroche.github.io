import { getCollection } from 'astro:content';
import { projects } from '../data/projects';
import decks from '../data/decks.json';
import { work } from '../data/manifesto';
import { topics } from '../data/topics';
import { relationships, overrides } from '../data/relationships';
import { classify, connect, type Item } from './recommendations';
import { href } from './content';

export async function catalog() {
  const items: Item[] = [];
  function add(
    kind: Item['kind'],
    path: string,
    title: string,
    description: string,
    summary: string,
    body = '',
  ) {
    const ids = classify(
      title,
      description + ' ' + summary,
      body,
      overrides[path],
    );
    items.push({
      kind,
      path,
      title,
      description,
      topics: ids,
      body: body + ' ' + summary,
    });
  }
  for (const { id, data, body } of await getCollection(
    'articles',
    (e) => !e.data.draft,
  ))
    add(
      'Articles',
      'articles/' + id + '/',
      data.title,
      data.description,
      [data.category, ...data.tags].join(' '),
      body,
    );
  for (const { id, data, body } of await getCollection(
    'caseStudies',
    (e) => !e.data.draft,
  ))
    add(
      'Case studies',
      'case-studies/' + id + '/',
      data.title,
      data.description,
      data.domain + ' ' + data.challenge,
      body,
    );
  for (const { id, data, body } of await getCollection('manifesto'))
    add(
      'Principles',
      'manifesto/#' + id,
      data.title,
      data.practice[0],
      data.pillar,
      [body, ...data.practice.slice(1), ...data.questions].join(' ') +
        ' Engineering Excellence Manifesto',
    );
  for (const p of projects)
    add(
      'Projects',
      'open-source/' + p.name + '/',
      p.name,
      p.summary,
      ['Open Source', p.category, ...p.tech].join(' '),
      [p.problem, p.approach, ...p.examples].join(' '),
    );
  for (const { id, en, fr } of decks)
    add(
      'Talks',
      'talks/#' + id,
      en.title,
      en.abstract[0],
      fr.title,
      [...en.abstract.slice(1), ...fr.abstract].join(' '),
    );
  add(
    'Book',
    work.book,
    'From Code to Leadership',
    'A book about technical leadership, growing your impact and leading engineering teams.',
    '',
  );
  // External articles can be absent in draft previews and the pre-commit fixture.
  const optional = [work.hex, work.quality, work.ai];
  const find = connect(items, relationships, optional);
  for (const path of Object.keys(overrides))
    if (!items.some((i) => i.path === path) && !optional.includes(path))
      throw new Error('Unknown topic override: ' + path);
  return { items, find };
}

export type Selection = ReturnType<Awaited<ReturnType<typeof catalog>>['find']>;
export function metadata(selection: Selection, site: URL, tags: string[] = []) {
  const names = selection?.item.topics.map((id) => topics[id][0]) ?? [];
  const mentions = selection?.mentions.map(({ path, title }) => ({
    '@type': 'CreativeWork' as const,
    name: title,
    url: new URL(href(path), site).href,
  }));
  return {
    keywords: [...new Set([...tags, ...names])],
    about: names.map((name) => ({ '@type': 'Thing' as const, name })),
    mentions: mentions?.length ? mentions : undefined,
  };
}
