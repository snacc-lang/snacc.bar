import { readFileSync } from 'node:fs'
import { parse } from 'smol-toml'
import { z } from 'astro/zod'

/** What snacc is called and what is said of it. The prints of `brand/` read the same file. */
const Page = z.object({ title: z.string(), about: z.string().optional() })
const Words = z.object({
  name: z.string(),
  line: z.string(),
  about: z.string(),
  address: z.url(),
  source: z.url(),
  version: z.string().regex(/^\d+\.\d+\.\d+(-[a-z]+\.\d+)?$/),
  license: z.url(),
  card: z.object({ alt: z.string() }),
  page: z.object({ index: Page, pictures: Page, play: Page, blog: Page, 404: Page, manual: Page }),
})

export const words = Words.parse(parse(readFileSync('words.toml', 'utf8')))
