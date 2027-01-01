import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'

const exec = promisify(execFile)

/** The source of snacc that the manual, the grammar and the compiler come from: `SNACC=../snacc`. */
export const checkout = resolve(process.env['SNACC'] ?? '../snacc')
/** Its compiler, `bin/snacc` in there if `SNACC_COMPILER` names no other. */
export const compiler = resolve(process.env['SNACC_COMPILER'] ?? join(checkout, 'bin/snacc'))
for (const path of [join(checkout, 'docs/README.md'), compiler]) {
  if (!existsSync(path)) throw new Error(`${path} is not there: SNACC has to be a checkout of snacc with its compiler built`)
}

export type Said = { code: number; out: string; error: string }

/** What a command says, also when it fails. */
export async function run(command: string, args: string[], options: { cwd?: string; env?: NodeJS.ProcessEnv; timeout?: number } = {}): Promise<Said> {
  const how = { timeout: 30_000, ...options, env: { ...process.env, ...options.env }, maxBuffer: 64 * 1024 * 1024 }
  try {
    const { stdout, stderr } = await exec(command, args, how)
    return { code: 0, out: stdout, error: stderr }
  } catch (why) {
    if (why instanceof Error && 'code' in why && typeof why.code === 'number' && 'stdout' in why && 'stderr' in why) {
      return { code: why.code, out: String(why.stdout), error: String(why.stderr) }
    }
    throw why
  }
}
