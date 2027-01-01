import { docsSchema } from '@astrojs/starlight/schema'
import { glob } from 'astro/loaders'
import { defineCollection } from 'astro:content'
import { z } from 'astro/zod'
import { manualLoader } from './manual/loader'
import { folders, name } from './site/posts'

export const collections = {
  blog: defineCollection({
    loader: glob({ base: '.', pattern: folders(import.meta.env.DEV), generateId: ({ entry }) => name(entry) }),
    schema: z.strictObject({ title: z.string(), about: z.string(), date: z.date() }),
  }),
  docs: defineCollection({
    loader: manualLoader(),
    // `lead` is what a module without a guide says of itself, and `full` tells pages with the same title apart.
    schema: docsSchema({ extend: z.object({ module: z.boolean().default(false), lead: z.string().optional(), full: z.string() }) }),
  }),
}
