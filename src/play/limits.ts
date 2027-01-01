/** What a program may have before the page stops it. */
export const LIMITS = {
  /** Milliseconds, for the compiler and for the program each. Waiting for somebody to type does not count. */
  time: 10_000,
  /** Milliseconds in which nothing of the compiler arrives, until the page no longer waits. */
  silence: 10_000,
  /** Bytes of output. */
  output: 256 * 1024,
  /** Pages of 64 KB. */
  memory: { program: 4096, compiler: 16384 },
  /** Bytes of one line that is typed. */
  line: 16 * 1024,
}
