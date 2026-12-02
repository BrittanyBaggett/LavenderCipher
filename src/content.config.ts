import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Learning Center articles (Markdown in src/content/learn/).
 *
 * Claims that need fact-checking before publication are wrapped in
 * <span class="verify" data-verify="note">…</span>. Run `npm run verify:list`
 * to produce VERIFY.md. Highlights show only in `npm run dev`.
 */
const learn = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/learn' }),
  schema: z.object({
    title: z.string().max(80),
    metaTitle: z.string().max(65).optional(),
    description: z.string().min(70).max(160),
    category: z.enum(['Basics', 'How attacks work', 'Tools & habits', 'Myths']),
    published: z.coerce.date(),
    updated: z.coerce.date().optional(),
    order: z.number().default(100),
    featured: z.boolean().default(false),
    /** Primary sources cited in the article. */
    references: z
      .array(z.object({ title: z.string(), publisher: z.string(), url: z.url() }))
      .default([]),
    relatedTools: z.array(z.string()).default([]),
    /** Sponsored content must name the sponsor; a disclosure banner is shown. */
    sponsor: z.object({ name: z.string(), url: z.url().optional() }).optional(),
  }),
});

export const collections = { learn };
