// `pnpm playground` makes the compiler that the page of the playground runs: snacc, compiled by itself to a module.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { checkout, compiler, run } from '../site/checkout.ts'
import { bounded } from './bound.ts'
import { DIR, MODULE } from './made.ts'
import { LIMITS } from './limits.ts'

await mkdir(DIR, { recursive: true })
const said = await run(compiler, ['build', join(checkout, 'compiler/playground.sn'), '--target', 'wasm32-wasi', '--out', MODULE], { timeout: 10 * 60_000 })
if (said.code !== 0) throw new Error(`snacc does not compile itself to a module:\n${said.error}`)
await writeFile(MODULE, bounded(await readFile(MODULE), LIMITS.memory.compiler))
console.log(`${MODULE} is there`)
