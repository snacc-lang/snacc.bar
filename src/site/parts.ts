import type { ThemedToken } from 'shiki'

/** A piece of code, and which of the colours it has: `code-word` and its like in the style sheet. */
export type Part = { text: string; kind?: string | undefined }

type Tokens = { codeToTokensBase: (text: string, how: { lang: string; theme: string }) => ThemedToken[][] }

/** What gives the parts of each line of a text. `kinds` has the name of each colour of the theme that has one. */
export function parting(highlighter: Tokens, theme: string, kinds: Record<string, string>) {
  const part = ({ content, color }: ThemedToken): Part => ({ text: content, kind: kinds[color?.toLowerCase() ?? ''] })
  return (text: string, lang: string): Part[][] => highlighter.codeToTokensBase(text, { lang, theme }).map(line => line.map(part))
}
