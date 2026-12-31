import { docsSchema } from '@astrojs/starlight/schema'
import { defineCollection } from 'astro:content'
import { z } from 'astro/zod'
import { manualLoader } from './manual/loader'

export const collections = {
  docs: defineCollection({
    loader: manualLoader(),
    // What a module says of itself stands below its name, and `full` tells pages with the same title apart.
    schema: docsSchema({ extend: z.object({ lead: z.string().optional(), full: z.string() }) }),
  }),
}
