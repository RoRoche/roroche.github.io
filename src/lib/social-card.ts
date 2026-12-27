import { createRequire } from 'node:module';
import sharp from 'sharp';
import { site } from '../data/site';

export interface SocialCard {
  title: string;
  section: string;
  label: string;
  icon: string;
  subtitle?: string;
}

const fontfile = createRequire(import.meta.url).resolve(
  '@fontsource-variable/roboto/files/roboto-latin-wght-normal.woff2',
);
const accent = '#91bfff';
const ink = '#edf2fa';
const escapeText = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// Measure the rendered glyphs, including accents and descenders, before compositing.
async function textBlock(
  markup: string,
  width: number,
  height: number,
  size: number,
  weight = 'Medium',
) {
  for (let px = size; px >= 14; px -= 2) {
    const { data, info } = await sharp({
      text: {
        text: markup,
        fontfile,
        font: 'Roboto ' + weight + ' ' + px,
        width,
        wrap: 'word-char',
        rgba: true,
      },
    })
      .png()
      .toBuffer({ resolveWithObject: true });
    if (info.width <= width && info.height <= height)
      return { input: data, width: info.width, height: info.height };
  }
  throw new Error('Social card text does not fit: ' + markup);
}

function caption(value: string, color: string) {
  return '<span foreground="' + color + '">' + escapeText(value) + '</span>';
}

function titleText(title: string) {
  // Fixed cards have an editorial break. For free-form titles, accent the final phrase.
  const split = title.includes('\n')
    ? title.indexOf('\n')
    : title.lastIndexOf(' ', Math.ceil(title.length * 0.65));
  if (split < 1) return caption(title, ink);
  return (
    caption(title.slice(0, split), ink) +
    title[split] +
    caption(title.slice(split + 1), accent)
  );
}

function backdrop(icon: string) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <defs>
      <radialGradient id="halo">
        <stop stop-color="#203859"/><stop offset="1" stop-color="#10141c"/>
      </radialGradient>
      <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
        <circle cx="12" cy="12" r="1.25" fill="#46688c" opacity=".52"/>
      </pattern>
    </defs>
    <rect width="1200" height="630" fill="#10141c"/>
    <circle cx="945" cy="310" r="315" fill="url(#halo)"/>
    <rect x="735" y="106" width="410" height="400" fill="url(#grid)"/>
    <path d="M66 107H1134M66 516H1134" stroke="#334359"/>
    <path d="M66 107H144" stroke="#91bfff" stroke-width="4"/>
    <g transform="translate(945 311)" stroke-linejoin="round" fill="none">
      <path d="M0 -196L170 -98V98L0 196L-170 98V-98Z" stroke="#45678e" stroke-width="2"/>
      <path d="M0 -148L128 -74V74L0 148L-128 74V-74Z" fill="#15243a" stroke="#91bfff" stroke-width="3"/>
      <path d="M-170 -98L-128 -74M128 -74L170 -98M0 148V196" stroke="#45678e" stroke-width="2"/>
      <g fill="#91bfff"><circle cx="-170" cy="-98" r="5"/><circle cx="170" cy="-98" r="5"/><circle cy="196" r="5"/></g>
      <path transform="translate(-72 -72) scale(6)" d="${icon}" stroke="#91bfff" stroke-width="1.45" stroke-linecap="round"/>
    </g>
  </svg>`);
}

export async function renderCard(card: SocialCard, host: string) {
  const name = await textBlock(
    caption(site.name.toUpperCase(), accent),
    540,
    42,
    26,
    'Bold',
  );
  const label = await textBlock(
    caption(card.label.toUpperCase(), ink),
    480,
    42,
    22,
  );
  const section = await textBlock(
    caption(card.section.toUpperCase(), accent),
    620,
    42,
    23,
    'Bold',
  );
  const domain = await textBlock(caption(host, '#a5b0c2'), 410, 42, 23);
  const subtitle =
    card.subtitle &&
    (await textBlock(
      caption(card.subtitle, '#bcc9db'),
      660,
      82,
      30,
      'Regular',
    ));
  const gap = subtitle ? subtitle.height + 34 : 0;
  const title = await textBlock(
    titleText(card.title),
    660,
    338 - gap,
    86,
    'Bold',
  );
  const top = Math.round(311 - (title.height + gap) / 2);
  return sharp(backdrop(card.icon))
    .composite([
      { input: name.input, left: 66, top: 46 },
      { input: label.input, left: 1134 - label.width, top: 48 },
      { input: title.input, left: 66, top },
      ...(subtitle
        ? [{ input: subtitle.input, left: 66, top: top + title.height + 34 }]
        : []),
      { input: section.input, left: 66, top: 558 },
      { input: domain.input, left: 1134 - domain.width, top: 556 },
    ])
    .png()
    .toBuffer();
}
