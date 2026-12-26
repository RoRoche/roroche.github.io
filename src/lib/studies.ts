import { getCollection, type CollectionEntry } from 'astro:content';
import { href } from './content';

export async function getStudies() {
  return (
    await getCollection(
      'caseStudies',
      ({ data }) =>
        !data.draft ||
        (import.meta.env.DEV && process.env.INCLUDE_DRAFTS === 'true'),
    )
  ).sort(
    (a, b) =>
      b.data.date.getTime() - a.data.date.getTime() ||
      a.data.domain.localeCompare(b.data.domain, 'en'),
  );
}
export function studyPath(id: string) {
  return href('case-studies/' + id + '/');
}
export function readingTime(study: CollectionEntry<'caseStudies'>) {
  const words = study.body?.trim().split(/\s+/).length ?? 0;
  return Math.max(1, Math.ceil(words / 200)) + ' min read';
}
