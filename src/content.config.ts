import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const baseArticleScheme = ({ category }: { category: string }) => ({
  loader: glob({ pattern: '**/*.{md,mdx}', base: `./src/content/${category}` }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    publishDate: z.coerce.date().optional().default(() => new Date()),
    category: z.literal(category),
    tags: z.array(z.string()).optional().default([]),
    layout: z.string().optional().default('../layouts/Layout.astro'),
    draft: z.boolean().optional().default(false),
  }),
} as const)

const armoredcoreCollection = defineCollection(baseArticleScheme({
  category: 'armoredcore',
}));
const techArchitectCollection = defineCollection(baseArticleScheme({
  category: 'tech',
}));
const philosophyCollection = defineCollection(baseArticleScheme({
  category: 'philosophy',
}));
const noteCollection = defineCollection(baseArticleScheme({
  category: 'note',
}));
const politicsCollection = defineCollection(baseArticleScheme({
  category: 'politics',
}));

export const collections = {
  armoredcore: armoredcoreCollection,
  tech: techArchitectCollection,
  philosophy: philosophyCollection,
  note: noteCollection,
  politics: politicsCollection,
};
