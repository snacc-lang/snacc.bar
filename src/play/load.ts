import { LIMITS } from './limits'

interface Compiler { address: string; size: number }

/** The compiler, and on the way how much of it is there, from 0 to 1. A server that falls silent is asked once more. */
export async function load(compiler: Compiler, arrived: (part: number) => void): Promise<WebAssembly.Module> {
  try {
    return await asked(compiler, arrived)
  } catch (why) {
    if (!(why instanceof Silent)) throw why
    return asked(compiler, arrived)
  }
}

class Silent extends Error {
  constructor() { super(`the server sent nothing for ${LIMITS.silence / 1000} s, run to try again`) }
}

async function asked({ address, size }: Compiler, arrived: (part: number) => void): Promise<WebAssembly.Module> {
  const given = new AbortController()
  const giveUp = () => given.abort(new Silent())
  let waiting = setTimeout(giveUp, LIMITS.silence)
  let bytes = 0
  arrived(0)
  try {
    const response = await fetch(address, { signal: given.signal })
    if (!response.ok || !response.body) throw new Error(`the server says ${response.status}`)
    const counted = response.body.pipeThrough(new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
      transform(piece, out) {
        clearTimeout(waiting)
        waiting = setTimeout(giveUp, LIMITS.silence)
        bytes += piece.length
        arrived(bytes / size)
        out.enqueue(piece)
      },
      // What is left is to compile it, which the server has no part in.
      flush: () => clearTimeout(waiting),
    }))
    return await WebAssembly.compileStreaming(new Response(counted, { headers: { 'Content-Type': 'application/wasm' } }))
  } catch (why) {
    // What a browser says of a stream that was given up is not why.
    throw given.signal.aborted ? given.signal.reason : why
  } finally {
    clearTimeout(waiting)
  }
}
