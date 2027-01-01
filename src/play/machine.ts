import { LIMITS } from './limits'
import type { Asked, Told } from './messages'
import { give, room } from './typed'

/** What the page hears: what the worker tells, and that the time was up. */
export type Heard = Told | { kind: 'late' }

/** Where programs are compiled and run: a worker, which can be thrown away with a program that does not end. */
export class Machine {
  private worker: Worker
  private timer: ReturnType<typeof setTimeout> | undefined
  /** Only a page that is isolated can share memory. Without it a program is told that there is no input. */
  private readonly line = crossOriginIsolated ? room() : undefined

  constructor(
    private readonly compiler: WebAssembly.Module,
    private readonly hear: (heard: Heard) => void,
  ) {
    this.worker = this.begun()
  }

  private begun(): Worker {
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    const ask = (asked: Asked) => worker.postMessage(asked)
    ask({ kind: 'begin', compiler: this.compiler, line: this.line })
    worker.addEventListener('message', ({ data }: MessageEvent<Told>) => {
      if (worker !== this.worker) return
      if (data.kind === 'built') this.watch()
      else if (data.kind !== 'printed' && !(data.kind === 'reads' && !data.forever)) clearTimeout(this.timer)
      if (data.kind === 'full') this.stop()
      this.hear(data)
    })
    worker.addEventListener('error', ({ message }) => {
      if (worker !== this.worker) return
      this.stop()
      this.hear({ kind: 'failed', what: message })
    })
    return worker
  }

  /** From now on there is only so much time. */
  private watch() {
    clearTimeout(this.timer)
    this.timer = setTimeout(() => {
      this.stop()
      this.hear({ kind: 'late' })
    }, LIMITS.time)
  }

  run(text: string, columns: number) {
    this.watch()
    this.worker.postMessage({ kind: 'run', text, columns } satisfies Asked)
  }

  format(text: string, columns: number) {
    this.watch()
    this.worker.postMessage({ kind: 'format', text, columns } satisfies Asked)
  }

  /** What the program waits for: a line, or that there are no more. */
  give(text: string | undefined) {
    if (!this.line) return
    this.watch()
    give(this.line, text)
  }

  /** Ends whatever runs. The next worker begins at once, so that the next program does not wait for it. */
  stop() {
    clearTimeout(this.timer)
    this.worker.terminate()
    this.worker = this.begun()
  }
}
