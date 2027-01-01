import type { Point } from './refusals'

/** Where a place of the compiler is in a text, as the editor counts. The compiler counts letters, and the editor the halves that some letters have. */
export function offset(text: string, { line, column }: Point): number {
  const lines = text.split('\n')
  const before = lines.slice(0, line - 1).reduce((sum, one) => sum + one.length + 1, 0)
  const letters = [...(lines[line - 1] ?? '')].slice(0, column - 1)
  return Math.min(before + letters.join('').length, text.length)
}

/** The smallest change that makes one text of another, so that the cursor stays where it is. */
export function change(before: string, after: string): { from: number; to: number; insert: string } {
  const shorter = Math.min(before.length, after.length)
  let from = 0
  while (from < shorter && before[from] === after[from]) from++
  let end = 0
  while (end < shorter - from && before.at(-1 - end) === after.at(-1 - end)) end++
  return { from, to: before.length - end, insert: after.slice(from, after.length - end) }
}
