/** What the page of the playground takes along from the checkout of snacc. */
declare module 'snacc:playground' {
  import type { LanguageRegistration, ThemeRegistration } from 'shiki'
  import type { Example } from './examples'

  export const grammar: LanguageRegistration
  export const theme: ThemeRegistration & { name: string }
  export const kinds: Record<string, string>
  export const examples: Example[]
  /** Where the compiler is, and how many bytes it has when it is there. */
  export const compiler: { address: string; size: number } | undefined
}
