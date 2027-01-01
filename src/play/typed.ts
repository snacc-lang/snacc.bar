import { LIMITS } from './limits'
import type { Keys } from './process'

// What somebody types goes to a program that waits for it, and so cannot be told: both look at the same memory.
// In front stand two numbers: whether a line is there, and how long it is. None of length 0 is the end.
const [THERE, LENGTH, HEAD] = [0, 1, 2 * Int32Array.BYTES_PER_ELEMENT]

export const room = () => new SharedArrayBuffer(HEAD + LIMITS.line)

/** Gives the waiting program a line, or the end. */
export function give(shared: SharedArrayBuffer, text: string | undefined) {
  const state = new Int32Array(shared, 0, 2)
  const bytes = new TextEncoder().encode(text === undefined ? '' : `${text}\n`).subarray(0, LIMITS.line)
  new Uint8Array(shared, HEAD).set(bytes)
  Atomics.store(state, LENGTH, bytes.length)
  Atomics.store(state, THERE, 1)
  Atomics.notify(state, THERE)
}

/** What a program in the worker reads from. `asks` is called when it has to wait, and whether it does so for good, and `waited` with how many milliseconds it did. */
export function keys(shared: SharedArrayBuffer, asks: (forever: boolean) => void, waited: (time: number) => void): Keys {
  const state = new Int32Array(shared, 0, 2)
  const wait = (most: number) => {
    if (Atomics.load(state, THERE) === 0) asks(most === Infinity)
    const began = performance.now()
    const isThere = Atomics.wait(state, THERE, 0, most) !== 'timed-out'
    waited(performance.now() - began)
    return isThere
  }
  return {
    wait,
    take() {
      wait(Infinity)
      const bytes = new Uint8Array(shared, HEAD, Atomics.load(state, LENGTH)).slice()
      Atomics.store(state, THERE, 0)
      return bytes
    },
  }
}
