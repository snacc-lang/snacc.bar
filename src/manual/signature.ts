import type { ElementContent } from 'hast'
import { h } from 'hastscript'
import { coloured } from '../site/code'

/** Longer than this, a signature has a line for each parameter, as `snacc format` lays it out. */
const WIDTH = 76

/** A signature with links to the types in it, for which `lead` gives an address by the name and what stands in front of its dot. */
export function signature(name: string, says: string, lead: (type: string, front: string) => string | undefined): ElementContent {
  let left = name.length
  let last = ''
  const lines = coloured(broken(says)).map(line =>
    line.flatMap(({ text, kind }): (ElementContent | string)[] => {
      // The name stands in front already.
      const skipped = Math.min(left, text.length)
      left -= skipped
      const rest = text.slice(skipped)
      if (!rest) return []
      const pieces = kind === 'type' ? rest.split(/(\w+)/).filter(Boolean) : [rest]
      return pieces.map(piece => {
        const front = /(\w+)\.$/.exec(last)?.[1] ?? ''
        last = (last + piece).slice(-80)
        const to = kind === 'type' ? lead(piece, front) : undefined
        if (to) return h('a', { class: 'code-type', href: to }, piece)
        return kind ? h('span', { class: `code-${kind}` }, piece) : piece
      })
    }),
  )
  const inner = lines.flatMap((line, i) => (i > 0 ? ['\n', ...line] : line))
  return h('pre', { class: 'signature' }, h('code', [h('a', { class: 'name', href: `#${encodeURIComponent(name)}` }, name), ...inner]))
}

/** A long line, broken at the parameters of its outermost parentheses. */
export function broken(says: string): string {
  if (says.includes('\n') || says.length <= WIDTH) return says
  const from = says.search(/(:=|:) \(/)
  const open = from < 0 ? -1 : says.indexOf('(', from)
  if (open < 0) return says
  const parts = ['']
  let deep = 0
  for (let at = open + 1; at < says.length; at++) {
    const letter = says.charAt(at)
    if (deep === 0 && letter === ')') {
      return `${says.slice(0, open + 1)}\n${parts.map(part => `    ${part.trim()}`).join('\n')}\n${says.slice(at)}`
    }
    if ('([{'.includes(letter)) deep++
    else if (')]}'.includes(letter)) deep--
    if (deep === 0 && letter === ',') parts.push('')
    else parts[parts.length - 1] += letter
  }
  return says
}
