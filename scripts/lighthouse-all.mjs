import lighthouse from '../lighthouserc.cjs';
import { readPages } from './seo.mjs';

// Resolve pages against the local preview, including its configured base path.
const config = structuredClone(lighthouse);
const { collect } = config.ci;
const pages = readPages('dist', new URL(collect.url[0]));
collect.url = [...pages]
  .filter(([, page]) => page.indexable)
  .map(([url]) => url)
  .sort();
if (!collect.url.length)
  throw new Error('No indexable pages in dist. Build the site first.');

export default config;
