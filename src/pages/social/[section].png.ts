import { getStudies } from '../../lib/studies';
import { createRequire } from 'node:module';
import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { cards } from '../../data/cards';
import { site } from '../../data/site';

export async function getStaticPaths() {
  const studies = await getStudies();
  return [
    ...Object.entries(cards),
    ...studies.map(({ id, data }) => [id, data.card] as const),
  ].map(([section, lines]) => ({
    params: { section },
    props: { lines },
  }));
}

const fontfile = createRequire(import.meta.url).resolve(
  '@fontsource-variable/roboto/files/roboto-latin-wght-normal.woff2',
);
const background =
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
<rect width="1200" height="630" fill="#10141c"/>
<g fill="none" stroke-width="2">
<path d="M955 81l200 115v230l-200 115-200-115V196Z" stroke="#39577e"/>
<path d="M955 161l130 75v150l-130 75-130-75V236Z" stroke="#91bfff"/>
</g></svg>`);

function line(value: string, top: number, font: string, color: string) {
  return {
    left: 72,
    top,
    input: {
      text: {
        fontfile,
        font: 'Roboto ' + font,
        rgba: true,
        text: `<span foreground="${color}">${value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</span>`,
      },
    },
  };
}

export const GET: APIRoute = async ({ props }) => {
  const [first, second, tagline] = props.lines;
  const png = await sharp(background)
    .composite([
      line(site.name.toUpperCase(), 76, 'Medium 26', '#91bfff'),
      line(first, 202, 'Bold 82', '#edf2fa'),
      line(second, 298, 'Bold 82', '#91bfff'),
      line(tagline, 454, '32', '#a5b0c2'),
    ])
    .png()
    .toBuffer();
  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/png' },
  });
};
