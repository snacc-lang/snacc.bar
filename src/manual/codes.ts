import { z } from 'astro/zod'
import { checkout, compiler, run } from '../site/checkout'

const Code = z.object({ code: z.string(), about: z.string(), example: z.string(), kind: z.enum(['Error', 'Panic', 'Check']) })
export type Code = z.infer<typeof Code>

/** Where the page about them is. */
export const CODES = 'manual/errors'
export const TITLE = 'Errors'

/** What a code stands for, if it is no mistake that stops the compiler. */
const when: Record<Code['kind'], string> = {
  Error: '',
  Panic: ' It stops the program while it runs.',
  Check: ' The program compiles, and [`snacc check`](/manual/tools/checks/) says it.',
}

/** Every code that the compiler can say, as `snacc explain` tells of them. */
export async function all(): Promise<Code[]> {
  const said = await run(compiler, ['explain', '--json'], { cwd: checkout })
  if (said.code !== 0) throw new Error(`snacc explain fails: ${said.error}`)
  return said.out.trimEnd().split('\n').map(line => Code.parse(JSON.parse(line)))
}

/** One page with all of them, so that the browser finds each. They stand together by their first word, which is a code itself for a few. */
export function explained(codes: Code[]): string {
  const groups = Map.groupBy(codes, ({ code }) => code.split('.')[0] ?? code)
  return [
    'Behind each message stands a code in brackets, such as `[borrow.value.busy]`. Here is what each one means, with a program that gets it. In a terminal, `snacc explain borrow.value.busy` says the same.',
    ...[...groups].toSorted(([a], [b]) => (a < b ? -1 : 1)).flatMap(([group, own]) => (own.some(({ code }) => code === group) ? own.map(described) : [`## ${group}`, ...own.map(described)])),
  ].join('\n\n')
}

const described = ({ code, about, example, kind }: Code) => `${code.includes('.') ? '###' : '##'} \`${code}\`\n\n${about}${when[kind]}\n\n\`\`\`\`snacc\n${example.trimEnd()}\n\`\`\`\``
