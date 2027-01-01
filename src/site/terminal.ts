import type { Part } from './parts'

// What the colours of the compiler are on a page, which has three and a quiet one.
const COLOURS: Record<string, string | undefined> = { 31: 'word', 35: 'word', 32: 'text', 33: 'text', 34: 'note', 36: 'type' }
// A colour or a style, or the frame of a link, which a terminal does not show.
// oxlint-disable-next-line no-control-regex
const ESCAPE = /\u001B\[(\d+)m|\u001B\]8;;[^\u001B]*\u001B\\/g

/** What a program prints in a terminal, as the parts of each line. */
export function printed(text: string): Part[][] {
  const lines: Part[][] = [[]]
  let [colour, quiet, under, from]: [string | undefined, boolean, boolean, number] = [undefined, false, false, 0]
  const add = (piece: string) => {
    const kind = [colour ?? (quiet ? 'note' : undefined), under ? 'under' : undefined].filter(Boolean).join(' ') || undefined
    for (const [i, line] of piece.split('\n').entries()) {
      if (i > 0) lines.push([])
      if (line) lines.at(-1)?.push({ text: line, kind })
    }
  }
  for (const found of text.matchAll(ESCAPE)) {
    add(text.slice(from, found.index))
    from = found.index + found[0].length
    const code = found[1]
    if (code === '0') [colour, quiet, under] = [undefined, false, false]
    else if (code === '2' || code === '22') quiet = code === '2'
    else if (code === '4' || code === '24') under = code === '4'
    else if (code !== undefined && (code in COLOURS || code === '39')) colour = COLOURS[code]
  }
  add(text.slice(from))
  return lines
}
