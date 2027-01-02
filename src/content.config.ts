import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    date: z.coerce.date(),
    lastmod: z.coerce.date().optional(),
    lang: z.enum(['pt-BR', 'en']),
    translationKey: z.string().optional(),
    kind: z.enum(['technical-note', 'class-archive']),
    subtitle: z.string().optional(),
    summary: z.string().optional(),
    tags: z.array(z.string()).default([]),
    categories: z.array(z.string()).default([]),
    math: z.boolean().default(false),
    featured: z.boolean().default(false),
  }),
});

const publications = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/publications' }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    authors: z.array(z.string()),
    date: z.coerce.date(),
    type: z.enum(['journal', 'conference', 'preprint', 'thesis']),
    venue: z.string(),
    venueShort: z.string().optional(),
    doi: z.string().optional(),
    arxivId: z.string().optional(),
    abstract: z.string().default(''),
    summary: z.string().optional(),
    tags: z.array(z.string()).default([]),
    featured: z.boolean().default(false),
    note: z.string().optional(),
    urlPdf: z.string().optional(),
    urlProceedings: z.string().optional(),
    urlDataset: z.string().optional(),
    urlCode: z.string().optional(),
    bibtex: z.string().optional(),
  }),
});

const events = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/events' }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    event: z.string(),
    eventUrl: z.string().optional(),
    location: z.string().optional(),
    date: z.coerce.date(),
    dateEnd: z.coerce.date().optional(),
    summary: z.string().optional(),
    abstract: z.string().default(''),
    tags: z.array(z.string()).default([]),
    featured: z.boolean().default(false),
    featuredImage: z.string().optional(),
    imageCaption: z.string().optional(),
    imageAlt: z.string().optional(),
    imageWidth: z.number().optional(),
    imageHeight: z.number().optional(),
    presentationNote: z.string().optional(),
    note: z.string().optional(),
    authors: z
      .array(
        z.object({
          name: z.string(),
          affiliation: z.string(),
        }),
      )
      .default([]),
    links: z
      .array(
        z.object({
          label: z.string(),
          url: z.string(),
        }),
      )
      .default([]),
  }),
});

export const collections = { posts, publications, events };
