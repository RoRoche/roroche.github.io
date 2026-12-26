import type { APIRoute } from 'astro';
import { renderMermaidSVG } from 'beautiful-mermaid';
import { getStudies } from '../../../lib/studies';

export async function getStaticPaths() {
  return (await getStudies()).flatMap(({ id, data }) =>
    ['dark', 'light'].map((theme) => ({
      params: { id, theme },
      props: { diagram: data.diagram },
    })),
  );
}

export const GET: APIRoute = ({ params, props }) => {
  const dark = params.theme === 'dark';
  const svg = renderMermaidSVG(props.diagram, {
    bg: dark ? '#10141c' : '#f7f9fc',
    fg: dark ? '#edf2fa' : '#182230',
    accent: dark ? '#91bfff' : '#245b9e',
    line: dark ? '#91bfff' : '#245b9e',
    border: dark ? '#526b91' : '#7287a3',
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
