import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { syncArticles } from './sync-articles.mjs';

const demoArticles = [
  {
    slug: 'designing-resilient-services-with-clear-boundaries',
    title: 'Designing Resilient Services with Clear Boundaries',
    description:
      'A practical walkthrough of boundaries, ownership and collaboration in distributed systems.',
    date: '2026-02-14',
    category: 'architecture',
    tags: ['architecture', 'resilience', 'design'],
    color: '#1f4f8f',
    body: `## Why boundaries matter

Lorem ipsum dolor sit amet, consectetur adipiscing elit. Vestibulum placerat, lectus sed tempor fermentum, magna sem tempus est, eget lacinia elit mauris ac dui.

## Trade-offs in the real world

Praesent interdum sem sit amet diam posuere, quis feugiat augue malesuada. Sed non gravida augue, et feugiat lorem.`,
  },
  {
    slug: 'quality-feedback-loops-that-actually-help',
    title: 'Quality Feedback Loops That Actually Help',
    description:
      'How to make quality checks fast enough to support delivery instead of slowing it down.',
    date: '2026-05-21',
    category: 'testing',
    tags: ['testing', 'quality', 'feedback-loop'],
    color: '#4a2d87',
    body: `## Fast signals first

Lorem ipsum dolor sit amet, consectetur adipiscing elit. Aenean hendrerit placerat enim, non consequat tortor porttitor eget.

## Keeping confidence high

Integer sed eros ac nunc viverra lacinia. Curabitur quis justo quis lectus convallis tempor nec vel augue.`,
  },
  {
    slug: 'leading-technical-change-with-small-safe-steps',
    title: 'Leading Technical Change with Small, Safe Steps',
    description:
      'Patterns for moving teams and systems forward while reducing delivery risk.',
    date: '2026-09-10',
    category: 'leadership',
    tags: ['leadership', 'delivery', 'technical-leadership'],
    color: '#0f6e5f',
    body: `## Start from clarity

Lorem ipsum dolor sit amet, consectetur adipiscing elit. Maecenas at orci ac turpis porta varius et vel turpis.

## Build trust with consistency

Morbi semper massa at purus placerat, in dictum lectus pharetra. Sed id tortor non lorem varius pellentesque.`,
  },
];

async function writeDemoRepository(source) {
  await rm(source, { recursive: true, force: true });
  await mkdir(source, { recursive: true });
  for (const article of demoArticles) {
    const directory = join(source, article.slug);
    await mkdir(directory, { recursive: true });
    await sharp({
      create: {
        width: 1200,
        height: 630,
        channels: 3,
        background: article.color,
      },
    })
      .png()
      .toFile(join(directory, 'header.png'));
    await writeFile(
      join(directory, 'post.md'),
      `---
title: ${article.title}
description: ${article.description}
status: published
published_at: ${article.date}
category: ${article.category}
tags: [${article.tags.join(', ')}]
image: header.png
---
${article.body}
`,
    );
  }
}

export async function syncDemoArticles(destination = process.cwd()) {
  const source = resolve(destination, '.external/demo-articles');
  await writeDemoRepository(source);
  return syncArticles(source, destination, {
    includeDrafts: true,
    base: process.env.BASE_PATH || '/',
  });
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  await syncDemoArticles(process.cwd());
}
