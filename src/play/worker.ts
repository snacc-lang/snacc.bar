import { bounded } from './bound'
import { LIMITS } from './limits'
import type { Asked, Told } from './messages'
import { bytes, file, given, run, Sink, Source } from './process'
import { refusals } from './refusals'
import { keys } from './typed'

const SOURCE = 'main.sn'
const MODULE = 'main.wasm'
const TARGET = ['--target', 'wasm32-wasi']

const tell = (told: Told) => postMessage(told)

/** A text that comes in pieces, each of which may end within a letter. */
function text(take: (piece: string) => void): Sink {
  const decoder = new TextDecoder()
  return new Sink(piece => take(decoder.decode(piece, { stream: true })))
}

/** Runs the compiler on one file, which it can also read as its input. */
function snacc(compiler: WebAssembly.Module, source: string, args: string[], columns: number) {
  const said = { out: '', error: '' }
  const files = new Map([[SOURCE, file(source)]])
  const end = run(compiler, ['snacc', ...args], [`COLUMNS=${columns}`], {
    input: new Source(given(source)),
    output: text(piece => { said.out += piece }),
    error: text(piece => { said.error += piece }),
  }, files)
  if (end.kind === 'broke') throw new Error(`the compiler stopped: ${end.what}`)
  return { ...said, code: end.code, files }
}

/** What the compiler makes of the program, or nothing when it refuses it, which is told. */
function made(compiler: WebAssembly.Module, source: string, args: string[], columns: number) {
  const all = snacc(compiler, source, [...args, '--color', 'always', '--quiet'], columns)
  if (all.code === 0) return all
  const checked = snacc(compiler, source, ['check', '--json', SOURCE, ...TARGET], columns)
  tell({ kind: 'refused', said: all.error || all.out, refusals: refusals(checked.out) })
  return undefined
}

function play(module: Uint8Array, line: SharedArrayBuffer | undefined) {
  let [printed, idle] = [0, 0]
  const show = () => text(piece => {
    printed += piece.length
    // The page ends this worker then. Until it does, nothing more is said.
    if (printed > LIMITS.output) {
      tell({ kind: 'full' })
      for (;;) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0)
    }
    tell({ kind: 'printed', text: piece })
  })
  const input = new Source(line && keys(line, forever => tell({ kind: 'reads', forever }), waited => { idle += waited }))
  const program = new WebAssembly.Module(bounded(module, LIMITS.memory.program))
  const began = performance.now()
  const end = run(program, ['main'], [], { input, output: show(), error: show() }, new Map())
  tell({ kind: 'ended', end, took: performance.now() - began - idle })
}

let ready: { compiler: WebAssembly.Module; line: SharedArrayBuffer | undefined } | undefined

function answer(asked: Asked) {
  if (asked.kind === 'begin') {
    ready = asked
    return
  }
  if (!ready) throw new Error('there is no compiler yet')
  if (asked.kind === 'format') {
    // Under WASI the compiler cannot write a file with the permissions that it had, so the program comes and goes through the streams.
    const laid = made(ready.compiler, asked.text, ['format', '-', '--as', SOURCE], asked.columns)
    if (laid) tell({ kind: 'formatted', text: laid.out })
    return
  }
  const began = performance.now()
  const module = bytes(made(ready.compiler, asked.text, ['build', SOURCE, '--out', MODULE, ...TARGET], asked.columns)?.files.get(MODULE))
  if (!module) return
  tell({ kind: 'built', took: performance.now() - began })
  play(module, ready.line)
}

addEventListener('message', ({ data }: MessageEvent<Asked>) => {
  try {
    answer(data)
  } catch (why) {
    tell({ kind: 'failed', what: why instanceof Error ? why.message : String(why) })
  }
})
