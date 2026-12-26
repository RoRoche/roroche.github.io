import { catalog } from '../../lib/content-catalog';
import type { APIRoute } from 'astro';
import { createIndex, type CustomRecord } from 'pagefind';
import { topics } from '../../data/topics';

import { searchable } from '../../lib/search.mjs';
import { href } from '../../lib/content';

export async function getStaticPaths() {
  const records: CustomRecord[] = [];
  function add(
    kind: string,
    path: string,
    title: string,
    text: string,
    labels: string[] = [],
  ) {
    const url = href(path);
    records.push({
      url,
      language: 'en',
      filters: { topic: labels },
      meta: { title, kind, path: url },
      content: searchable(
        [title, text, ...labels]
          .join(' ')
          .replace(/\]\([^)]+\)/g, ']')
          .replace(/[*#`[\]]/g, '')
          .replace(/\s+/g, ' '),
      ),
    });
  }
  for (const item of (await catalog()).items) {
    add(
      item.kind,
      item.path,
      item.title,
      item.description + ' ' + item.body,
      item.topics.map((id) => topics[id][0]),
    );
  }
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
