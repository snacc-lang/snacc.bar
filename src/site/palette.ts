import { readFileSync } from 'node:fs'
import { z } from 'astro/zod'
import type { ThemeRegistration } from 'shiki'

const Colour = z.object({ name: z.string(), hex: z.string().regex(/^#[0-9a-f]{6}$/) })
const Both = z.object({ day: Colour, night: Colour })
const Palettes = z.object({
  midnight: z.object({ paper: Colour, ink: Colour, accent: Colour, glow: Colour }),
  code: z.object({ word: Both, text: Both, type: Both }),
})

const palettes = Palettes.parse(JSON.parse(readFileSync('brand/palettes.json', 'utf8')))

export const { paper, ink, accent, glow } = palettes.midnight
export const { code } = palettes

/** The colours as the variables that every style sheet uses. */
export const variables = `:root{${[
  ...Object.entries(palettes.midnight).map(([role, { hex }]) => `--${role}:${hex}`),
  ...Object.entries(code).map(([role, { day, night }]) => `--code-${role}:light-dark(${day.hex},${night.hex})`),
].join(';')}}`

export type Time = 'day' | 'night'

/** What a comment is written in: the text, nearer to its ground. */
export const note: Record<Time, string> = { day: mixed(ink.hex, paper.hex, 0.7), night: mixed(paper.hex, ink.hex, 0.7) }

/** A page with one program shows all colours. One with twenty stays calm, and leaves types and options in that of the text. */
export type Tone = 'full' | 'calm'

/** The scopes of the grammar for editors that have a colour. The rest has that of the text. */
export function theme(time: Time, tone: Tone = 'full'): ThemeRegistration {
  const [text, ground] = time === 'day' ? [ink.hex, paper.hex] : [paper.hex, ink.hex]
  const type = tone === 'full' ? code.type[time].hex : text
  const scopes = (scope: string[], foreground: string, fontStyle = '') => ({ scope, settings: { foreground, fontStyle } })
  return {
    name: `snacc-${time}`,
    type: time === 'day' ? 'light' : 'dark',
    colors: { 'editor.background': ground, 'editor.foreground': text },
    settings: [
      { settings: { foreground: text, background: ground } },
      scopes(['comment', 'punctuation.definition.comment'], note[time], 'italic'),
      scopes(['keyword', 'storage', 'variable.language', 'meta.attribute', 'meta.attribute entity.name.type'], code.word[time].hex),
      scopes(['string', 'constant'], code.text[time].hex),
      scopes(['entity.name.type', 'support.type', 'support.class'], type),
      scopes(['keyword.operator', 'storage.type.function.arrow', 'meta.embedded', 'punctuation.section', 'string.unquoted.argument.shell'], text),
      scopes(['entity.name.command.shell'], code.word[time].hex),
      scopes(['constant.other.option.shell', 'constant.other.option.dash.shell', 'string.unquoted.argument constant.other.option'], type),
    ],
  }
}

/** So much of the first and the rest of the second. */
function mixed(front: string, back: string, share: number) {
  const parts = (hex: string) => [1, 3, 5].map(at => Number.parseInt(hex.slice(at, at + 2), 16))
  const behind = parts(back)
  return `#${parts(front).map((value, i) => Math.round(value * share + (behind[i] ?? 0) * (1 - share)).toString(16).padStart(2, '0')).join('')}`
}
