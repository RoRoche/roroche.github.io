import { pillars, guides } from '../data/topic-guides';
import { topics } from '../data/topics';
import { href } from './content';
import type { Item } from './recommendations';
import type { PageData } from './structured-data';
import type { topicGuide } from './topic-guide';

const resourceTypes = {
  Articles: 'BlogPosting',
  Projects: 'SoftwareSourceCode',
  Talks: 'CreativeWork',
  'Case studies': 'Article',
  Principles: 'CreativeWork',
  Book: 'Book',
} as const satisfies Record<Item['kind'], string>;

export const directoryName = 'Software Engineering Topics';
export const directoryDescription =
  'Explore Romain Rochegude’s engineering principles, articles, talks, open source projects and case studies across architecture, quality, automation and leadership.';

export function topicMetadata(guide?: ReturnType<typeof topicGuide>): PageData {
  return ({ person, url }) => {
    const absolute = (path: string) => new URL(href(path), url).href;
    const crumbs = [
      { name: 'Home', item: absolute('') },
      { name: 'Engineering Topics', item: absolute('topics/') },
    ];
    if (guide) crumbs.push({ name: guide.title, item: url });
    const entries = guide
      ? guide.groups.flatMap((group) =>
          group.entries.map((entry) => ({
            '@type': resourceTypes[entry.kind],
            name: entry.title,
            url: absolute(entry.path),
          })),
        )
      : Object.values(pillars)
          .flat()
          .map((id) => ({
            '@type': 'CollectionPage' as const,
            name: topics[id][0],
            description: guides[id].seo.description,
            url: absolute('topics/' + id + '/'),
          }));
    return [
      {
        '@type': 'CollectionPage',
        name: guide?.title ?? directoryName,
        description: guide?.seo.description ?? directoryDescription,
        url,
        author: person,
        inLanguage: 'en',
        about: guide
          ? {
              '@type': 'DefinedTerm',
              name: guide.title,
              description: guide.seo.definition,
            }
          : undefined,
        breadcrumb: {
          '@type': 'BreadcrumbList',
          itemListElement: crumbs.map((crumb, index) => ({
            '@type': 'ListItem' as const,
            position: index + 1,
            ...crumb,
          })),
        },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: entries.length,
          itemListElement: entries.map((item, index) => ({
            '@type': 'ListItem' as const,
            position: index + 1,
            item,
          })),
        },
      },
    ];
  };
}
