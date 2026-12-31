import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHighlighterCore, createOnigurumaEngine, type LanguageRegistration, type ThemedToken } from 'shiki'
import { z } from 'astro/zod'
import { checkout } from './checkout'
import { code, note, theme } from './palette'

// The grammar has no names of ours, so it is only looked at as far as they are needed.
const Grammar = z.looseObject({ name: z.literal('snacc'), scopeName: z.string(), patterns: z.array(z.unknown()), repository: z.record(z.string(), z.unknown()) })
const file = join(checkout, 'editors/textmate/snacc.tmLanguage.json')

/** The language for the highlighter, from the grammar that editors use. */
export const snacc: LanguageRegistration = JSON.parse(JSON.stringify(Grammar.parse(JSON.parse(readFileSync(file, 'utf8')))))

const highlighter = await createHighlighterCore({ langs: [snacc, import('shiki/langs/sh.mjs')], themes: [theme('day')], engine: createOnigurumaEngine(import('shiki/wasm')) })
const kinds = new Map([
  [code.word.day.hex, 'word'],
  [code.text.day.hex, 'text'],
  [code.type.day.hex, 'type'],
  [note.day, 'note'],
])

/** A piece of code, and which of the colours it has: `code-word` and its like in the style sheet. */
export type Part = { text: string; kind?: string | undefined }

const part = ({ content, color }: ThemedToken): Part => ({ text: content, kind: kinds.get(color?.toLowerCase() ?? '') })

/** The parts of each line. */
export function coloured(text: string, lang: 'snacc' | 'sh' = 'snacc'): Part[][] {
  return highlighter.codeToTokensBase(text, { lang, theme: 'snacc-day' }).map(line => line.map(part))
}
