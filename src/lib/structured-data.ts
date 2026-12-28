import type { Graph, Thing } from 'schema-dts';
import { topics } from '../data/topics';
import { site } from '../data/site';
import { href } from './content';
import portrait from '../assets/romain-rochegude.jpg';

export type PageData = (context: {
  person: { '@id': string };
  url: string;
  image: string;
}) => Thing[];

export function structuredData(
  canonical: URL,
  image: string,
  pageData: PageData,
) {
  const home = new URL(href(), canonical).href;
  const person = { '@id': home + '#person' };
  const graph: Graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        ...person,
        name: site.name,
        givenName: 'Romain',
        familyName: 'Rochegude',
        alternateName: 'RoRoche',
        url: new URL(href('about/'), canonical).href,
        image: new URL(portrait.src, canonical).href,
        jobTitle: 'Software Architect & IT Technical Manager',
        worksFor: { '@type': 'Organization', name: 'Accenture' },
        affiliation: { '@type': 'CollegeOrUniversity', name: 'ISIMA' },
        sameAs: [
          site.github,
          site.linkedin,
          site.medium,
          site.dev,
          site.sessionize,
        ],
        knowsAbout: [
          ...new Set([
            ...Object.values(topics).map(([name]) => name),
            'Domain-Driven Design',
            'Hexagonal Architecture',
            'Java',
            'Test-Driven Development',
            'Architecture Testing',
            'DevSecOps',
            'Generative AI',
            'Engineering Management',
            'Mentoring',
            'Teaching',
          ]),
        ],
      },
      ...pageData({
        person,
        url: canonical.href,
        image: new URL(image, canonical).href,
      }),
    ],
  };
  // Article metadata can contain HTML, including a closing script tag.
  return JSON.stringify(graph).replaceAll('<', '\\u003c');
}
