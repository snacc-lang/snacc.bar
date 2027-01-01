import { readdir, readFile, stat, symlink, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { install, itself, scripts, shipped, typed, windows } from '../src/programs/sessions'
import { checkout, compiler, run } from '../src/site/checkout'
import { changed, output, refusal, source, within } from '../src/site/program'
import { printed } from '../src/site/terminal'
import { words } from '../src/site/words'
import { read } from './page'

const page = read('index.html')
const [acorns, snacks, note, basket] = await Promise.all([source('acorns'), source('snacks'), source('words'), source('basket')])
/** What the page shows of it: the basket after all in it has moved. */
const moved = changed(basket, '{pantry.len()} in the pantry', '{basket.len()} in the basket')
const bare = (message: string) => printed(message).map(line => line.map(({ text }) => text).join('')).join('\n')

/** What the last command prints when all are typed in a directory with only the sources. */
async function session(lines: string[]): Promise<string> {
  return within(async dir => {
    for (const part of ['compiler', 'library', 'packages']) await symlink(join(checkout, part), join(dir, part))
    let last = ''
    for (const line of lines) {
      const [command = '', ...rest] = line.split(' ')
      const said = await run(command === 'snacc' ? compiler : command, rest, { cwd: dir })
      if (said.code !== 0) throw new Error(`${line} fails: ${said.out}${said.error}`)
      last = said.out.trim()
    }
    return last
  })
}

async function laid(text: string): Promise<string> {
  return within(async dir => {
    const file = join(dir, 'main.sn')
    await writeFile(file, `${text}\n`)
    await run(compiler, ['format', file])
    return (await readFile(file, 'utf8')).trimEnd()
  })
}

test('the programs are on the page, and it has what they print', async () => {
  expect(page.texts('pre.listing')).toEqual([acorns, snacks, note, moved])
  expect(page.texts('pre.output')).toEqual([await output(acorns), await output(snacks), 'hello world'])
  expect(await output(note, { 'notes/today.md': 'find more acorns' })).toBe('3 words')
  expect(await output(basket)).toBe('3 in the pantry')
  await expect(output(note)).rejects.toThrow('this program fails')
  await expect(output('main := (sys: System) { nothing() }')).rejects.toThrow('this program fails')
})

test('the messages are those of the compiler', async () => {
  const said = await Promise.all([refusal(changed(acorns, 'mut acorns', 'acorns')), refusal(changed(snacks, /\n +Seeds\(n\) =>.*/, '')), refusal(moved)])
  expect(page.texts('pre.message')).toEqual(said.map(bare))
  expect(['change.name.immutable', 'match.arm.missing', 'move.value.used'].map((code, i) => said[i]?.includes(code))).toEqual([true, true, true])
  await expect(refusal(acorns)).rejects.toThrow('the compiler takes this program')
  expect(() => changed(acorns, 'hedgehogs', '')).toThrow('no longer has')
})

test('the programs are laid out as `snacc format` does it', async () => {
  for (const text of [acorns, snacks, note, basket]) expect(await laid(text)).toBe(text)
  expect(await laid(acorns.replace(' := ', ':='))).toBe(acorns)
})

test('every command that is named is one', async () => {
  const help = (await run(compiler, ['--help'])).out
  const isCommand = (name: string) => new RegExp(`^ *${name}\\b`, 'm').test(help)
  const named = page.texts('dt').filter(text => text.startsWith('snacc ')).map(text => text.replace('snacc ', ''))
  expect(named.length).toBeGreaterThan(5)
  expect(named.filter(name => !isCommand(name))).toEqual([])
  expect(isCommand('fly')).toBe(false)
})

describe('the sizes', () => {
  /** Whether a rounded size is within a quarter of the real one. */
  const near = (said: string, bytes: number) => {
    const [, number, unit] = /About (\d+) (KB|MB)/.exec(said) ?? []
    const size = Number(number) * (unit === 'MB' ? 1_000_000 : 1_000)
    return Math.abs(bytes - size) <= size / 4
  }
  const fact = (name: string) => page.texts('dd')[page.texts('dt').indexOf(name)] ?? ''

  test('are those of the compiler and of a small program', async () => {
    expect(near(fact('The compiler'), (await stat(compiler)).size)).toBe(true)
    const small = await within(async dir => {
      await run(compiler, ['package', 'new', 'hello'], { cwd: dir })
      await run(compiler, ['build', 'hello'], { cwd: dir })
      return (await stat(join(dir, 'hello/hello'))).size
    })
    expect(near(fact('Hello world'), small)).toBe(true)
  })

  test('may not be far off', () => {
    expect([near('About 20 KB', 26_000), near('About 7 MB', 5_000_000), near('', 1)]).toEqual([false, false, false])
  })
})

describe('what is typed works', () => {
  const lines = typed.split('\n')
  test('as the page has it', () => {
    expect(page.texts('pre.code')).toEqual([shipped, itself, install, windows, typed])
  })
  test.each([
    [itself.split('\n'), ''],
    [lines, 'hello world'],
    [[...lines, 'snacc test hello'], '✓ 1 passed'],
    [[...lines, 'snacc build hello'], ''],
    [['snacc lsp --help'], undefined],
    [['snacc package add --help'], undefined],
    [['snacc explain change.name.immutable'], undefined],
    [['snacc package new hello', 'snacc build hello --target aarch64-macos', 'snacc build hello --target x86_64-windows'], undefined],
  ])('%j', async (typing, said) => {
    const got = await session(typing)
    if (said !== undefined) expect(got).toBe(said)
  })
  test('the short addresses lead to the release, and nothing goes into a shell unread', async () => {
    const rules = (await readFile('public/_redirects', 'utf8')).split('\n')
    for (const script of scripts) expect(rules).toContain(`/${basename(script)} ${script} 302`)
    const blind = /\|\s*(sudo\s+)?(sh|bash|zsh|iex)\b/
    for (const text of page.texts('pre.code')) expect(text).not.toMatch(blind)
    expect('curl https://snacc.bar | sh').toMatch(blind)
  })
  // Nobody can install what is not published, so that CI does not publish a page that says so.
  test.runIf(process.env['CI'])('and the release has what installs it', async () => {
    const isThere = async (address: string) => (await fetch(address, { method: 'HEAD' })).ok
    expect(await Promise.all(scripts.map(isThere))).toEqual(scripts.map(() => true))
    expect(await isThere(`${scripts[0]}.nothing`)).toBe(false)
  })
  test('and what does not is told', async () => {
    await expect(session(['snacc nonsense'])).rejects.toThrow('snacc nonsense fails')
  })
})

test('the page has the words of the brand', () => {
  expect(page.html).toContain(words.line.replace(/\.$/, ''))
})

test('the programs in the guide and the templates are taken by the compiler', async () => {
  const files = (await readdir('brand', { recursive: true })).filter(name => name.endsWith('.typ'))
  const programs = (await Promise.all(files.map(async file => [...(await readFile(join('brand', file), 'utf8')).matchAll(/^( *)```\n(.*?)^ *```$/gms)].map(([, indent = '', text = '']) => text.replaceAll(new RegExp(`^${indent}`, 'gm'), ''))))).flat()
  expect(programs.length).toBeGreaterThan(0)
  for (const text of programs) {
    await within(async dir => {
      await writeFile(join(dir, 'main.sn'), text.includes('main :=') ? text : `main := (sys: System) {\n${text}}`)
      const said = await run(compiler, ['build', 'main.sn', '--out', 'program'], { cwd: dir })
      expect(said.code, said.error).toBe(0)
    })
  }
})
