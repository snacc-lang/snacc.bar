import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { compiler, run } from './checkout'

/** What `inside` gives, called with a directory that is there only for it. */
export async function within<T>(inside: (dir: string) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(join(tmpdir(), 'snacc-'))
  try {
    return await inside(dir)
  } finally {
    await rm(dir, { recursive: true })
  }
}

/** One of the programs that the front page shows. */
export const source = async (name: string) => (await readFile(`src/programs/${name}.sn`, 'utf8')).trimEnd()

/** What the program prints, started beside these files. One that is refused, or that fails, is a mistake on the page. */
export async function output(text: string, beside: Record<string, string> = {}): Promise<string> {
  return within(async dir => {
    for (const [name, content] of Object.entries(beside)) {
      await mkdir(dirname(join(dir, name)), { recursive: true })
      await writeFile(join(dir, name), content)
    }
    await writeFile(join(dir, 'main.sn'), `${text}\n`)
    const said = await run(compiler, ['run', 'main.sn'], { cwd: dir })
    if (said.code !== 0) throw new Error(`this program fails:\n${text}\n\n${said.error}`)
    return said.out.trimEnd()
  })
}

/** What the compiler says of a program that it refuses, with the colours of a terminal, 64 characters wide. */
export async function refusal(text: string): Promise<string> {
  return within(async dir => {
    await writeFile(join(dir, 'main.sn'), `${text}\n`)
    const said = await run(compiler, ['build', 'main.sn', '--color', 'always'], { cwd: dir, env: { COLUMNS: '64' } })
    if (said.code === 0) throw new Error(`the compiler takes this program, and the page says that it does not:\n${text}`)
    return said.error.split('\n').map(line => line.trimEnd()).join('\n').trim()
  })
}

/** The program with a change that has to change something. */
export function changed(text: string, from: string | RegExp, to: string): string {
  const out = text.replace(from, to)
  if (out === text) throw new Error(`the program no longer has ${from} in it`)
  return out
}
