import { z } from 'astro/zod'
import { checkout, compiler, run } from '../site/checkout'

/** Where the source of the library is in the checkout. */
export const HOME = 'compiler'

const Entry = z.object({
  module: z.string(),
  about: z.string(),
  name: z.string(),
  kind: z.enum(['type', 'interface', 'function', 'method', 'value']),
  says: z.string(),
  doc: z.string(),
  at: z.object({ file: z.string(), line: z.int().positive() }),
})
export type Entry = z.infer<typeof Entry>

/** `methods` has those of the types of this module, and of the types of others that it adds to. */
export type Module = {
  name: string
  about: string
  file: string
  types: Entry[]
  functions: Entry[]
  values: Entry[]
  methods: Map<string, Entry[]>
}

export const owner = (entry: Entry) => entry.name.slice(0, entry.name.indexOf('.'))
export const slug = (module: string) => `manual/${module.replaceAll('.', '/')}`

/** All modules of the library, as `snacc doc` tells of them. */
export async function library(): Promise<Map<string, Module>> {
  const said = await run(compiler, ['doc', '--all', '--json', '--library', HOME], { cwd: checkout })
  if (said.code !== 0) throw new Error(`snacc doc fails: ${said.error}`)
  const modules = new Map<string, Module>()
  for (const line of said.out.trimEnd().split('\n')) {
    const entry = Entry.parse(JSON.parse(line))
    const module: Module = modules.get(entry.module) ?? { name: entry.module, about: entry.about, file: entry.at.file, types: [], functions: [], values: [], methods: new Map() }
    modules.set(entry.module, module)
    if (entry.kind === 'method') module.methods.set(owner(entry), [...(module.methods.get(owner(entry)) ?? []), entry])
    else if (entry.kind === 'function') module.functions.push(entry)
    else if (entry.kind === 'value') module.values.push(entry)
    else module.types.push(entry)
  }
  return modules
}
