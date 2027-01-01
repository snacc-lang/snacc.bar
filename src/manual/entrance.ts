import type { ElementContent } from 'hast'
import { h } from 'hastscript'
import { hastToHtml } from 'satteri'
import { addresses, target } from './guides'
import { listed, type Manual, type Part } from './manual'
import { sentence } from './reference'

/** The front page of the manual: first what the start of the docs sends somebody new to, and then what is in each part in the place of its table. */
export function entrance(manual: Manual): string {
  const start = manual.start()
  const parts = new Map(manual.contents().map(part => [part.file, part]))
  const blocks = start.tree.children
  const table = blocks.findIndex(({ type }) => type === 'table')
  if (table < 0) throw new Error(`${start.file} has no table of its parts`)
  const before = new Set(blocks.slice(0, table))
  const first = [...before].flatMap(addresses).flatMap(url => {
    const guide = manual.guides.get(target(start.file, url)?.file ?? '')
    return guide ? [h('a', { href: `/${manual.place(guide)}/` }, [h('b', guide.title), h('span', sentence(guide.about))])] : []
  })
  return manual.body(start, block => {
    if (before.has(block)) return ''
    if (block !== blocks[table]) return undefined
    const sections = listed(start.file, block).flatMap(({ file, about }) => {
      const part = parts.get(file)
      return part ? [section(part, about)] : []
    })
    return hastToHtml(h('div', [h('div', { class: 'first' }, first), h('div', { class: 'parts' }, sections)]))
  })
}

function section(part: Part, about = ''): ElementContent {
  return h('section', [
    h('div', [
      h('h2', h('a', { href: part.to }, part.title)),
      h('p', about && `${about.charAt(0).toUpperCase()}${about.slice(1)}.`),
    ]),
    h('ul', part.parts.map(({ title, to }) => h('li', h('a', { href: to }, title)))),
  ])
}
