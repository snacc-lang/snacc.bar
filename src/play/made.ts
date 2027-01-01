import { join, resolve } from 'node:path'

/** Where `pnpm playground` puts the compiler. */
export const DIR = resolve('built')
export const MODULE = join(DIR, 'snacc.wasm')
