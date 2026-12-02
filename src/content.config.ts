import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const editorial = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/editorial' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    category: z.enum(['Dinero y fútbol', 'Mercado y fichajes', 'El juego y sus números']),
    date: z.coerce.date(),
    order: z.number().int().positive(),
    figure: z.enum(['earnings', 'transfers']).optional(),
    glossary: z.object({ term: z.string(), definition: z.string() }).optional(),
    highlights: z.array(z.object({ term: z.string().min(1), definition: z.string().min(1) })).optional(),
    sources: z.array(z.object({ name: z.string(), url: z.url() })).min(1),
  }),
});

export const collections = { editorial };
