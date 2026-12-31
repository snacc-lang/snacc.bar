import { docsSchema } from '@astrojs/starlight/schema'
import { defineCollection } from 'astro:content'
import { z } from 'astro/zod'
import { manualLoader } from './manual/loader'

export const collections = {
  docs: defineCollection({
    loader: manualLoader(),
    // `lead` is what a module without a guide says of itself, and `full` tells pages with the same title apart.
    schema: docsSchema({ extend: z.object({ module: z.boolean().default(false), lead: z.string().optional(), full: z.string() }) }),
  }),
}
