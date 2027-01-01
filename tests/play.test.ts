import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { bounded } from '../src/play/bound'
import { shelves } from '../src/play/examples'
import { LIMITS } from '../src/play/limits'
import { LONGEST, packed, unpacked } from '../src/play/link'
import { MODULE } from '../src/play/made'
import { change, offset } from '../src/play/places'
import { bytes, file, given, run, Sink, Source } from '../src/play/process'
import { refusals } from '../src/play/refusals'
import { isWhole } from '../src/play/whole'
import { changed, output, source } from '../src/site/program'
import { attribute, DIST, files, read } from './page'

const acorns = `${await source('acorns')}\n`

describe('a link', () => {
  test.each(['', acorns, 'é漢😀\n', `${'a'.repeat(LONGEST)}`])('brings back what was put in', async text => {
    const fragment = await packed(text)
    expect(fragment).toMatch(/^#code=[\w-]*$/)
    expect(await unpacked(fragment)).toBe(text)
  })
  test('without a program is none', async () => {
    expect(await unpacked('')).toBeUndefined()
    expect(await unpacked('#start')).toBeUndefined()
  })
  test('that is broken, or that fills the memory, is refused', async () => {
    const whole = await packed(acorns)
    for (const bad of ['#code=%', '#code=abc', whole.slice(0, -9), await packed('a'.repeat(LONGEST + 1))]) await expect(unpacked(bad)).rejects.toThrow()
  })
})

test('a place of the compiler is found in a text', () => {
  const text = 'a\n  "é漢😀" x\n'
  expect(offset(text, { line: 1, column: 1 })).toBe(0)
  expect(text.slice(offset(text, { line: 2, column: 9 }))).toBe('x\n')
  expect(offset(text, { line: 9, column: 9 })).toBe(text.length)
})

test.each([['abc', 'abc'], ['', 'a'], ['aaa', 'aa'], ['main:=1', 'main := 1'], ['one two', 'one three two']])('%j becomes %j with one change', (before, after) => {
  const { from, to, insert } = change(before, after)
  expect(before.slice(0, from) + insert + before.slice(to)).toBe(after)
})

test('a program is told from a part of one, and from one that a browser cannot run', () => {
  expect([acorns, 'f := () { }\nmain := (sys: System) { }', 'f := () { }', '// main := ', 'main := (sys: System) { sys.net.listen(1) }'].map(isWhole)).toEqual([true, true, false, false, false])
})

test('only what stops a program is a refusal', () => {
  const at = { file: 'main.sn', from: { line: 1, column: 1 }, to: { line: 1, column: 2 } }
  const line = (level: string) => JSON.stringify({ level, code: 'a.b', what: 'no', at })
  expect(refusals(`${line('warn')}\n${line('error')}\n`)).toEqual([{ level: 'error', code: 'a.b', what: 'no', at }])
  expect(() => refusals('{"level":"error"}')).toThrow()
})

test('a module has no more memory than it may', () => {
  const made = (limits: number[]) => Uint8Array.of(0, 0x61, 0x73, 0x6d, 1, 0, 0, 0, 5, limits.length + 1, 1, ...limits, 7, 5, 1, 1, 0x6d, 2, 0)
  for (const limits of [[0, 1], [1, 1, 200, 1]]) {
    const { m } = new WebAssembly.Instance(new WebAssembly.Module(bounded(made(limits), 3))).exports
    if (!(m instanceof WebAssembly.Memory)) throw new Error('the module lost its memory')
    expect(m.grow(2)).toBe(1)
    expect(() => m.grow(1)).toThrow()
  }
  expect(() => bounded(made([0, 4]), 3)).toThrow('begins with 4 pages')
  expect(() => bounded(Uint8Array.of(0, 0x61, 0x73, 0x6d, 1, 0, 0, 0), 3)).toThrow('no memory')
})

test.runIf(process.env['CI'])('the site is published with the compiler', () => {
  expect(existsSync(MODULE)).toBe(true)
  expect(readdirSync(join(DIST, '_astro')).some(name => name.endsWith('.wasm'))).toBe(true)
})

describe.runIf(existsSync(MODULE))('as a module', async () => {
  const snacc = existsSync(MODULE) ? await WebAssembly.compile(readFileSync(MODULE)) : undefined

  function outcome(module: WebAssembly.Module, args: string[], typed = '', all = new Map<string, ReturnType<typeof file>>()) {
    const said = { out: '', error: '' }
    const stream = (name: keyof typeof said) => new Sink(piece => { said[name] += new TextDecoder().decode(piece) })
    const end = run(module, args, ['COLUMNS=64'], { input: new Source(given(typed)), output: stream('out'), error: stream('error') }, all)
    return { ...said, end }
  }

  /** The program of a text, or what the compiler says instead. */
  function built(text: string) {
    if (!snacc) throw new Error('there is no compiler')
    const all = new Map([['main.sn', file(text)]])
    const said = outcome(snacc, ['snacc', 'build', 'main.sn', '--target', 'wasm32-wasi', '--out', 'main.wasm', '--quiet'], '', all)
    const made = bytes(all.get('main.wasm'))
    return { said, program: made && new WebAssembly.Module(bounded(made, LIMITS.memory.program)) }
  }
  const played = (text: string, typed = '') => {
    const { said, program } = built(text)
    if (!program) throw new Error(said.error)
    return outcome(program, ['main'], typed)
  }

  test('the programs to choose from say what they say elsewhere', async () => {
    const all = (await shelves()).flatMap(({ examples }) => examples)
    expect(all.length).toBeGreaterThan(8)
    for (const { title, text } of all.filter(({ text: one }) => !one.includes('sys.stdin'))) expect(played(text).out.trimEnd(), title).toBe(await output(text))
    for (const { text } of all.filter(({ text: one }) => one.includes('sys.stdin'))) expect(played(text, '50\n').out).toMatch(/more|less|yes/)
  })

  test('a program that is opened from the docs is one that the compiler takes or explains', async () => {
    const links = new Set(files.flatMap(name => read(name).all('a.open').map(one => attribute(one, 'href') ?? '')))
    expect(links.size).toBeGreaterThan(50)
    const faults: string[] = []
    for (const link of links) {
      const text = (await unpacked(link.slice('/play/'.length))) ?? ''
      const { said, program } = built(text)
      if (!program && !/^main\.sn:\d+:\d+: |^  *\d+ \|/m.test(said.error)) faults.push(`${text}\n${said.error}`)
    }
    expect(faults).toEqual([])
  })

  test('a refusal has its code and its place', () => {
    const wrong = changed(acorns, 'mut acorns', 'acorns')
    if (!snacc) throw new Error('there is no compiler')
    const args = ['check', '-', '--json', '--target', 'wasm32-wasi']
    const said = outcome(snacc, ['snacc', ...args], wrong)
    expect(refusals(said.out).map(({ code, at }) => [code, at.from.line])).toEqual([['change.name.immutable', 3]])
  })

  test('what a module does not have is an error of the program', () => {
    expect(played('main := (sys: System) -> Result {\n    _ = sys.net.listen(8080)?\n    Ok(())\n}').error).toContain('not supported by this system')
    const full = played('main := (sys: System) {\n    mut all: List(List(int)) = []\n    for i in 0..1_000_000 { all.push!(List.repeat(i, 100_000)) }\n    sys.stdout.print("{all.len()}")\n}')
    expect([full.end, full.error]).toEqual([{ kind: 'ended', code: 101 }, expect.stringContaining('out of memory')])
    expect(played('deep := (n: int) -> int { n == 0 => 0, 1 + deep(n - 1) + n % 2 }\nmain := (sys: System) { sys.stdout.print("{deep(1_000_000_000)}") }').end).toMatchObject({ kind: 'broke', why: 'stack' })
  })

  test('files, time and waiting for input work', () => {
    const said = played(`use std.fs
use std.time
main := (sys: System) -> Result {
    fs.write_str(&sys.fs, "a.txt", "one")?
    sys.fs.make_dir("below")?
    sys.fs.rename("a.txt", "below/b.txt")?
    before := sys.clock.now()
    sys.clock.sleep(20 * time.millisecond)?
    sys.stdout.print("{fs.read_str(&sys.fs, "below/b.txt")?} {sys.clock.now() - before >= 20 * time.millisecond}")
    Ok(())
}
`)
    expect([said.error, said.out]).toEqual(['', 'one True\n'])
  })
})
