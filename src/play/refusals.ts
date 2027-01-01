import { z } from 'zod/mini'

const Point = z.object({ line: z.number(), column: z.number() })
const Place = z.object({ file: z.string(), from: Point, to: Point })
const Refusal = z.object({ level: z.string(), code: z.string(), what: z.string(), at: Place })

/** Something that the compiler has against a program, and where. Columns count letters from 1. */
export type Refusal = z.infer<typeof Refusal>
export type Point = z.infer<typeof Point>

/** What `snacc check --json` says, without what would not stop a program. */
export function refusals(said: string): Refusal[] {
  return said.split('\n').filter(Boolean).map(line => Refusal.parse(JSON.parse(line))).filter(({ level }) => level === 'error')
}

/** How the compiler writes where a refusal is. */
export const placed = ({ at }: Refusal) => `${at.file}:${at.from.line}:${at.from.column}`
