import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const CATEGORIES = {
  trajets: 'Trajets',
  portraits: 'Portraits passion',
  sante: 'Santé',
  'fat-bike': 'Fat bike',
  chroniques: 'Chroniques',
} as const;

export const DISCIPLINES = {
  route: 'Route',
  gravel: 'Gravel',
  mixte: 'Mixte',
  montagne: 'Montagne',
  'fat-bike': 'Fat bike',
} as const;

const articles = defineCollection({
  loader: glob({ pattern: '**/*.mdoc', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    category: z.enum(Object.keys(CATEGORIES) as [keyof typeof CATEGORIES]),
    cover: z.string().optional(),
    coverAlt: z.string().optional(),
    author: z.string().default('La Légende'),
    videos: z.array(z.string()).default([]),
    // Keystatic enregistre un champ conditionnel sous la forme { discriminant, value }.
    trajet: z.preprocess(
      (v: any) => (v && typeof v === 'object' && 'discriminant' in v ? (v.discriminant ? v.value : undefined) : v),
      z.object({
        discipline: z.enum(Object.keys(DISCIPLINES) as [keyof typeof DISCIPLINES]),
        gpx: z.string().optional().nullable().transform((v) => v || undefined),
        strava: z.string().url().optional().nullable().transform((v) => v || undefined),
        depart: z.string().optional(),
        region: z.string().optional(),
      }).optional(),
    ),
    faq: z.array(z.object({ q: z.string(), r: z.string() })).default([]),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    legacyCategories: z.array(z.string()).default([]),
    wpId: z.number().optional(),
  }),
});

const hebdos = defineCollection({
  loader: glob({ pattern: '**/*.mdoc', base: './src/content/hebdos' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    numero: z.number(),
    wpId: z.number().optional(),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '**/*.mdoc', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date().optional(),
    updated: z.coerce.date().optional(),
    wpId: z.number().optional(),
  }),
});

export const collections = { articles, hebdos, pages };
