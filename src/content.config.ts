import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { REGION_CODES } from './lib/regions';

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
        regionsCiblees: z.array(z.enum(REGION_CODES)).default([]),
      }).optional(),
    ),
    faq: z.array(z.object({ q: z.string(), r: z.string() })).default([]),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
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
    // Champs des nouveaux hebdos (2026+). Les 28 archives de 2021 ne les ont pas.
    draft: z.boolean().default(false),
    cover: z.string().optional().nullable().transform((v) => v || undefined),
    coverAlt: z.string().optional(),
    sujet: z.string().optional(),
    preheader: z.string().optional(),
    articles: z.array(z.string()).default([]),
    citation: z.preprocess(
      (v: any) => (v && typeof v === 'object' && !v.texte ? undefined : v),
      z.object({ texte: z.string(), source: z.string().optional() }).optional(),
    ),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '**/*.mdoc', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date().optional(),
    updated: z.coerce.date().optional(),
  }),
});

const produits = defineCollection({
  loader: glob({ pattern: '**/*.mdoc', base: './src/content/produits' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    prix: z.number(),
    photo: z.string().optional(),
    photos: z.array(z.string()).default([]),
    tailles: z.array(z.string()).default([]),
    surCommande: z.boolean().default(false),
    epuise: z.boolean().default(false),
    stripe: z.string().optional(),
    ordre: z.number().default(10),
    draft: z.boolean().default(false),
  }),
});

export const TYPES_EVENEMENT = {
  gravel: 'Gravel',
  route: 'Route',
  mtb: 'MTB',
  'course-a-pied': 'Course à pied',
  trail: 'Trail',
} as const;

const evenements = defineCollection({
  loader: glob({ pattern: '**/*.mdoc', base: './src/content/evenements' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    dateFin: z.coerce.date().optional(),
    type: z.enum(['gravel', 'route', 'mtb', 'course-a-pied', 'trail']),
    lieu: z.string(),
    lien: z.string().url().optional(),
    distance: z.string().optional(),
    description: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { articles, hebdos, pages, produits, evenements };
