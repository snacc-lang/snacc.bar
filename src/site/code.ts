import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHighlighterCore, createOnigurumaEngine, type LanguageRegistration } from 'shiki'
import { z } from 'astro/zod'
import { checkout } from './checkout'
import { code, note, theme } from './palette'
import { parting, type Part } from './parts'

// The grammar has no names of ours, so it is only looked at as far as they are needed.
const Grammar = z.looseObject({ name: z.literal('snacc'), scopeName: z.string(), patterns: z.array(z.unknown()), repository: z.record(z.string(), z.unknown()) })
const file = join(checkout, 'editors/textmate/snacc.tmLanguage.json')

/** The language for the highlighter, from the grammar that editors use. */
export const snacc: LanguageRegistration = JSON.parse(JSON.stringify(Grammar.parse(JSON.parse(readFileSync(file, 'utf8')))))

/** What the colours of a program are told apart by. The editor of the playground has the same, in the browser. */
export const day = theme('day')
export const kinds = { [code.word.day.hex]: 'word', [code.text.day.hex]: 'text', [code.type.day.hex]: 'type', [note.day]: 'note' }

const highlighter = await createHighlighterCore({ langs: [snacc, import('shiki/langs/sh.mjs')], themes: [day], engine: createOnigurumaEngine(import('shiki/wasm')) })
const parted = parting(highlighter, 'snacc-day', kinds)

/** The parts of each line. */
export const coloured = (text: string, lang: 'snacc' | 'sh' = 'snacc'): Part[][] => parted(text, lang)
