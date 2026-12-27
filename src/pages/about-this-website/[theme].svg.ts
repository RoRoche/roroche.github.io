import type { APIRoute } from 'astro';
import { renderMermaidSVG } from 'beautiful-mermaid';

export function getStaticPaths() {
  return ['dark', 'light'].map((theme) => ({ params: { theme } }));
}
const architecture = `graph TD
  A[Articles] --> B[Import]
  B --> C[Astro build]
  S[Site source] --> C
  C --> D[Pages]
  C --> E[Search index]
  D --> F[GitHub Pages]
  E --> F`;

export const GET: APIRoute = ({ params }) => {
  const dark = params.theme === 'dark';
  const accent = dark ? '#91bfff' : '#245b9e';
  const svg = renderMermaidSVG(architecture, {
    bg: dark ? '#171e2a' : '#ffffff',
    fg: dark ? '#edf2fa' : '#182230',
    accent,
    line: accent,
    border: accent,
    font: 'Arial',
    padding: 8,
    transparent: true,
  }).replace(/@import url\([^\n]+/g, '');
  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Content-Security-Policy':
        "default-src 'none'; style-src 'unsafe-inline'",
    },
  });
};
