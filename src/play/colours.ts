import { createHighlighterCoreSync } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import { grammar, kinds, theme } from 'snacc:playground'
import { parting } from '../site/parts'

/** A longer program is shown without colours, since all of it is coloured again with each letter. */
const LONGEST = 50_000

const parted = parting(createHighlighterCoreSync({ langs: [grammar], themes: [theme], engine: createJavaScriptRegexEngine() }), theme.name, kinds)

/** The pieces of a program that have a colour, in their order. */
export function colours(text: string): { from: number; to: number; kind: string }[] {
  if (text.length > LONGEST) return []
  const out: { from: number; to: number; kind: string }[] = []
  let at = 0
  for (const line of parted(text, 'snacc')) {
    for (const { text: piece, kind } of line) {
      if (kind) out.push({ from: at, to: at + piece.length, kind })
      at += piece.length
    }
    at += 1
  }
  return out
}
