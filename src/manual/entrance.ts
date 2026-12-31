import type { ElementContent } from 'hast'
import { h } from 'hastscript'
import { hastToHtml } from 'satteri'
import { listed, type Manual, type Part } from './manual'

/** The front page of the manual: what the start of the docs says, with what is in each part in the place of its table. */
export function entrance(manual: Manual): string {
  const start = manual.start()
  const parts = new Map(manual.contents().map(part => [part.file, part]))
  return manual.body(start, block => {
    if (block.type !== 'table') return undefined
    const sections = listed(start.file, block).flatMap(({ file, about }) => {
      const part = parts.get(file)
      return part ? [section(part, about)] : []
    })
    return hastToHtml(h('div', { class: 'parts' }, sections))
  })
}

function section(part: Part, about = ''): ElementContent {
  return h('section', [
    h('h2', h('a', { href: part.to }, part.title)),
    h('p', about && `${about.charAt(0).toUpperCase()}${about.slice(1)}.`),
    h('ul', part.parts.map(({ title, to }) => h('li', h('a', { href: to }, title)))),
  ])
}
