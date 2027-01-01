import { Directory, Fd, File, type Inode, PreopenDirectory, WASI, wasi } from '@bjorn3/browser_wasi_shim'

const NANOSECONDS = 1_000_000
/** How a question to `poll_oneoff` is laid out in memory, and how large its answer is. */
const ASKED = { size: 48, kind: 8, file: 16, clock: 16, time: 24, flags: 40 }
const ANSWER = 32

/** How a program ended: with a code of its own, or without one. */
export type End = { kind: 'ended'; code: number } | { kind: 'broke'; why: 'stack' | 'trap'; what: string }

/** A stream that a program writes to. It is a pipe and no terminal, so a program colours nothing and asks for no size. */
export class Sink extends Fd {
  constructor(private readonly take: (bytes: Uint8Array) => void) {
    super()
  }

  override fd_fdstat_get() {
    return { ret: wasi.ERRNO_SUCCESS, fdstat: new wasi.Fdstat(wasi.FILETYPE_SOCKET_STREAM, 0) }
  }

  override fd_write(data: Uint8Array) {
    this.take(data)
    return { ret: wasi.ERRNO_SUCCESS, nwritten: data.length }
  }
}

/** Where somebody types. */
export type Keys = {
  /** Whether there is something within so many milliseconds. */
  wait: (most: number) => boolean
  /** The next line, which is waited for. It is empty at the end. */
  take: () => Uint8Array<ArrayBuffer>
}

/** A text as what somebody types, all at once. */
export function given(text: string): Keys {
  let left = new TextEncoder().encode(text)
  return {
    wait: () => true,
    take() {
      const all = left
      left = new Uint8Array()
      return all
    },
  }
}

/** What a program reads. Without keys there is nowhere to read from. */
export class Source extends Fd {
  private left = new Uint8Array()

  constructor(private readonly keys?: Keys) {
    super()
  }

  waits = (most: number): boolean => this.left.length > 0 || !this.keys || this.keys.wait(most)

  override fd_fdstat_get() {
    return { ret: wasi.ERRNO_SUCCESS, fdstat: new wasi.Fdstat(wasi.FILETYPE_SOCKET_STREAM, 0) }
  }

  override fd_read(size: number) {
    if (!this.keys) return { ret: wasi.ERRNO_NOTSUP, data: new Uint8Array() }
    if (this.left.length === 0) this.left = this.keys.take()
    const data = this.left.slice(0, size)
    this.left = this.left.slice(size)
    return { ret: wasi.ERRNO_SUCCESS, data }
  }
}

export type Streams = { input: Source; output: Sink; error: Sink }

/** Runs a module to its end, in a directory that is there only for it, with `tmp` in it. What it leaves in `files` stays there. */
export function run(module: WebAssembly.Module, args: string[], env: string[], streams: Streams, files: Map<string, Inode>): End {
  const system = new WASI(args, env, [streams.input, streams.output, streams.error, new PreopenDirectory('.', files.set('tmp', new Directory(new Map())))], { debug: false })
  // The shim waits for one time and for nothing else, and is busy meanwhile.
  const poll = (asked: number, answers: number, count: number, happened: number) => {
    if (!(memory instanceof WebAssembly.Memory)) throw new Error('this is no program for WASI')
    return waited(new DataView(memory.buffer), streams.input, { asked, answers, count, happened })
  }
  const instance = new WebAssembly.Instance(module, { wasi_snapshot_preview1: { ...system.wasiImport, poll_oneoff: poll } })
  const { memory, _start } = instance.exports
  if (!(memory instanceof WebAssembly.Memory) || typeof _start !== 'function') throw new Error('this is no program for WASI')
  try {
    return { kind: 'ended', code: system.start({ exports: { memory, _start: () => _start() } }) }
  } catch (why) {
    if (why instanceof WebAssembly.RuntimeError) return { kind: 'broke', why: 'trap', what: why.message }
    // Each engine has its own error for a stack that is full, and nothing else comes from a program like this.
    if (why instanceof RangeError || (why instanceof Error && why.name === 'InternalError')) return { kind: 'broke', why: 'stack', what: why.message }
    throw why
  }
}

/** Waits until something that was asked for is there, and says what: a time that is over, something to read, or a place to write, which is always there. */
function waited(view: DataView, input: Source, { asked, answers, count, happened }: Record<'asked' | 'answers' | 'count' | 'happened', number>): number {
  const now = (clock: number) => (clock === wasi.CLOCKID_REALTIME ? Date.now() : performance.now())
  const all = Array.from({ length: count }, (_, i) => {
    const at = asked + i * ASKED.size
    const [name, kind] = [view.getBigUint64(at, true), view.getUint8(at + ASKED.kind)]
    if (kind !== wasi.EVENTTYPE_CLOCK) return { name, kind, reads: kind === wasi.EVENTTYPE_FD_READ && view.getUint32(at + ASKED.file, true) === 0, left: 0 }
    const time = Number(view.getBigUint64(at + ASKED.time, true)) / NANOSECONDS
    const isMoment = (view.getUint16(at + ASKED.flags, true) & wasi.SUBCLOCKFLAGS_SUBSCRIPTION_CLOCK_ABSTIME) !== 0
    return { name, kind, reads: false, left: isMoment ? Math.max(time - now(view.getUint32(at + ASKED.clock, true)), 0) : time }
  })
  const most = Math.min(...all.filter(({ reads }) => !reads).map(({ left }) => left))
  const asks = all.some(({ reads }) => reads)
  const typed = asks && input.waits(most)
  if (!asks) pause(most)
  const there = all.filter(({ reads, left }) => (reads ? typed : left <= (typed ? 0 : most)))
  for (const [i, { name, kind }] of there.entries()) new wasi.Event(name, wasi.ERRNO_SUCCESS, kind).write_bytes(view, answers + i * ANSWER)
  view.setUint32(happened, there.length, true)
  return wasi.ERRNO_SUCCESS
}

/** Waits for time. Where a page is not isolated, the only way is to be busy. */
function pause(most: number) {
  const end = performance.now() + most
  if (typeof SharedArrayBuffer !== 'undefined') Atomics.wait(new Int32Array(new SharedArrayBuffer(Int32Array.BYTES_PER_ELEMENT)), 0, 0, most)
  while (performance.now() < end);
}

/** The text of a file, or its bytes. */
export const file = (text: string): Inode => new File(new TextEncoder().encode(text))
export const bytes = (inode: Inode | undefined): Uint8Array | undefined => (inode instanceof File ? inode.data : undefined)
