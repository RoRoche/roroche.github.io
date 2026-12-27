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
    updated: z.coerce.date().optional(),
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
    coverWidths: z.array(z.number().int().positive()).optional(),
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
const caseStudies = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/case-studies' }),
  schema: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    date: z.coerce.date(),
    domain: z.string().min(1),
    context: z.string().min(1),
    role: z.string().min(1),
    challenge: z.string().min(1),
    card: z.tuple([z.string(), z.string(), z.string()]),
    diagram: z.string().min(1),
    diagramAlt: z.string().min(1),
    draft: z.boolean().default(true),
  }),
});
export const collections = { articles, manifesto, caseStudies };
