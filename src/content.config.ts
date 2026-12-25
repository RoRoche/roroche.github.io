import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { reading, work } from './data/manifesto';
import { glob } from 'astro/loaders';

const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    tags: z.array(z.string()),
    category: z.enum([
      'architecture',
      'testing',
      'devops',
      'leadership',
      'software-engineering',
      'ai',
    ]),
    image: z.string(),
    draft: z.boolean().default(false),
    source: z.url(),
  }),
});
const manifesto = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/manifesto' }),
  schema: z.object({
    title: z.string().min(1),
    short: z.string().min(1),
    pillar: z.enum(['Architecture', 'Quality', 'Automation', 'Leadership']),
    practice: z.array(z.string().min(1)).min(1),
    work: z
      .array(
        z
          .string()
          .refine((key) => Object.hasOwn(work, key), 'Unknown work reference'),
      )
      .min(1),
    reading: z.array(
      z
        .string()
        .refine(
          (key) => Object.hasOwn(reading, key),
          'Unknown reading reference',
        ),
    ),
    questions: z.array(z.string()),
  }),
});
export const collections = { articles, manifesto };
