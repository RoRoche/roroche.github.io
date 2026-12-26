import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { createIndex, type CustomRecord } from 'pagefind';
import { projects } from '../../data/projects';
import decks from '../../data/decks.json';
import { searchable } from '../../lib/search.mjs';
import { href } from '../../lib/content';

export async function getStaticPaths() {
  const records: CustomRecord[] = [];
  function add(
    kind: string,
    path: string,
    title: string,
    ...parts: (string | undefined)[]
  ) {
    const url = href(path);
    records.push({
      url,
      language: 'en',
      meta: { title, kind, path: url },
      content: searchable(
        [title, ...parts]
          .join(' ')
          .replace(/\]\([^)]+\)/g, ']')
          .replace(/[*#`[\]]/g, '')
          .replace(/\s+/g, ' '),
      ),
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
      body,
      ...data.tags,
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
      data.challenge,
      body,
      data.domain,
    );
  for (const { id, data, body } of await getCollection('manifesto'))
    add(
      'Principles',
      'manifesto/#' + id,
      data.title,
      body,
      ...data.practice,
      ...data.questions,
      data.pillar,
      'Engineering Excellence Manifesto',
    );
  for (const p of projects)
    add(
      'Projects',
      'open-source/' + p.name + '/',
      p.name,
      p.summary,
      p.problem,
      p.approach,
      ...p.tech,
      ...p.examples,
      p.category,
    );
  for (const { id, en, fr } of decks)
    add(
      'Talks',
      'talks/#' + id,
      en.title,
      ...en.abstract,
      fr.title,
      ...fr.abstract,
    );
  add(
    'Book',
    'book/',
    'From Code to Leadership',
    'A book about technical leadership, growing your impact and leading engineering teams.',
  );
  add(
    'Pages',
    'about/',
    'About Romain Rochegude',
    'Software architect, IT technical manager at Accenture, ISIMA teacher, speaker and open source contributor.',
  );
  add(
    'Pages',
    'contact/',
    'Contact Romain Rochegude',
    'Get in touch about speaking, conferences, podcasts, teaching, writing and collaboration.',
  );
  const { index, errors } = await createIndex();
  if (!index) throw new Error(errors.join('\n'));
  try {
    for (const record of records) {
      const result = await index.addCustomRecord(record);
      if (result.errors.length) throw new Error(result.errors.join('\n'));
    }
    const bundle = await index.getFiles();
    if (bundle.errors.length) throw new Error(bundle.errors.join('\n'));
    return bundle.files.map(({ path, content }) => ({
      params: { path },
      props: { content },
    }));
  } finally {
    await index.deleteIndex();
  }
}

export const GET: APIRoute = ({ params, props }) => {
  const type = params.path?.endsWith('.js')
    ? 'text/javascript'
    : params.path?.endsWith('.json')
      ? 'application/json'
      : 'application/octet-stream';
  return new Response(props.content, { headers: { 'Content-Type': type } });
};
