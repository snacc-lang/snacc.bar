import { readFileSync } from 'node:fs'
import { z } from 'astro/zod'
import type { ThemeRegistration } from 'shiki'

const Colour = z.object({ name: z.string(), hex: z.string().regex(/^#[0-9a-f]{6}$/) })
const Palettes = z.object({
  colour: z.object({ field: Colour, ink: Colour, paper: Colour, accent: Colour, glow: Colour }),
  code: z.object({ word: Colour, text: Colour, type: Colour }),
})
export type Colour = z.infer<typeof Colour>

const palettes = Palettes.parse(JSON.parse(readFileSync('brand/palettes.json', 'utf8')))

export const { field, ink, paper, accent, glow } = palettes.colour
export const { code } = palettes

/** The colours as the variables that every style sheet uses. */
export const variables = `:root{${[
  ...Object.entries(palettes.colour).map(([role, { hex }]) => `--${role}:${hex}`),
  ...Object.entries(code).map(([role, { hex }]) => `--code-${role}:${hex}`),
].join(';')}}`

/** What a comment is written in: the text, nearer to its ground. */
export const note = mixed(paper.hex, ink.hex, 0.66)

/** The scopes of the grammar for editors that have a colour. The rest has that of the text. Code stands on ink by day and by night, so there is one theme. */
export const theme: ThemeRegistration & { name: string } = {
  name: 'snacc-ink',
  type: 'dark',
  colors: { 'editor.background': ink.hex, 'editor.foreground': paper.hex },
  settings: [
    { settings: { foreground: paper.hex, background: ink.hex } },
    scopes(['comment', 'punctuation.definition.comment'], note),
    scopes(['keyword', 'storage', 'variable.language', 'meta.attribute', 'meta.attribute entity.name.type'], code.word.hex),
    scopes(['string', 'constant'], code.text.hex),
    scopes(['entity.name.type', 'support.type', 'support.class'], code.type.hex),
    scopes(['keyword.operator', 'storage.type.function.arrow', 'meta.embedded', 'punctuation.section', 'string.unquoted.argument.shell'], paper.hex),
    scopes(['entity.name.command.shell'], code.word.hex),
    scopes(['constant.other.option.shell', 'constant.other.option.dash.shell', 'string.unquoted.argument constant.other.option'], code.type.hex),
  ],
}

function scopes(scope: string[], foreground: string) {
  return { scope, settings: { foreground } }
}

/** So much of the first and the rest of the second. */
export function mixed(front: string, back: string, share: number) {
  const behind = parts(back)
  return `#${parts(front).map((value, i) => Math.round(value * share + (behind[i] ?? 0) * (1 - share)).toString(16).padStart(2, '0')).join('')}`
}

/** Red, green and blue, from 0 to 255. */
export function parts(hex: string): number[] {
  return [1, 3, 5].map(at => Number.parseInt(hex.slice(at, at + 2), 16))
}
