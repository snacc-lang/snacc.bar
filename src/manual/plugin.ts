import { satteriHeadingIdsPlugin } from '@astrojs/markdown-satteri'
import type { Element } from 'hast'
import { h } from 'hastscript'
import type { HastPluginEntry, MdastPluginDefinition, MdastPluginEntry } from 'satteri'
import { coloured } from '../site/code'
import { own } from './guides'
import { RUNS } from '../play/opened'
import { isWhole } from '../play/whole'
import type { Manual } from './manual'

/** The languages of blocks that are snacc: those without a name, and the programs that the suite of snacc runs. */
const PART = 'parts'
const SNACC = new Set(['', 'snacc', 'sn', 'test', 'tests', PART, 'wrong'])

/** Letters that a first column may have until it takes the room of the others. */
export const NARROW = 24

/** Makes the Markdown of a checkout fit the site: headings have their names, code leads to what it names, and has its colours. */
export function fitted(manual: Manual): MdastPluginEntry {
  const plugin: MdastPluginDefinition = {
    name: 'snacc-manual',
    heading(node, context) {
      const name = own(node)
      if (name) context.setField(node, 'data', { hProperties: { id: name } })
    },
    inlineCode(node, context) {
      const parent = context.parent(node)
      if (parent?.type === 'link' || parent?.type === 'heading') return
      const to = manual.named(node.value)
      if (to) context.replaceNode(node, { type: 'link', url: to, children: [{ type: 'inlineCode', value: node.value }] })
    },
    code(node, context) {
      if (!SNACC.has(node.lang ?? '')) return
      if (node.lang !== PART && isWhole(node.value)) context.setField(node, 'meta', RUNS)
      context.setField(node, 'lang', 'snacc')
    },
  }
  return plugin
}

/** A link to each part of a text, that is seen when somebody points at its heading. The names of a module lead to themselves. */
export function anchored(): HastPluginEntry[] {
  return [satteriHeadingIdsPlugin(), {
    name: 'snacc-anchors',
    element: {
      filter: ['h2', 'h3', 'h4'],
      visit(node, context) {
        const id = node.properties['id']
        const text = context.textContent(node)
        if (typeof id === 'string' && id !== text) context.appendChild(node, { type: 'element', tagName: 'a', properties: { className: ['anchor'], href: `#${encodeURIComponent(id)}`, ariaLabel: `Link to ${text}` }, children: [] })
      },
    },
  }, {
    name: 'snacc-inline',
    element: {
      filter: ['code'],
      visit(node, context) {
        const parent = context.parent(node)
        if (parent?.type === 'element' && parent.tagName === 'pre') return
        const text = context.textContent(node)
        const parts = coloured(text, text.startsWith('snacc ') ? 'sh' : 'snacc').flat()
        if (parts.some(({ kind }) => kind)) context.replaceNode(node, h('code', { ...node.properties, class: 'inline' }, parts.map(({ text: part, kind }) => (kind ? h('span', { class: `code-${kind}` }, part) : part))))
      },
    },
  }, {
    name: 'snacc-entries',
    element: {
      filter: ['table'],
      visit(node, context) {
        const [heads = [], ...rows] = elements(node, 'tr').map(row => [...elements(row, 'th'), ...elements(row, 'td')])
        const firsts = rows.map(([first]) => (first ? context.textContent(first).length : 0))
        if (Math.max(0, ...firsts) <= NARROW) return
        context.replaceNode(node, h('dl', { class: 'entries' }, rows.map(([first, ...others]) => h('div', [
          h('dt', first?.children ?? []),
          // The last column is what the others are about, and says so itself.
          ...others.flatMap((cell, i) => (cell.children.length === 0 ? [] : [h('dd', i < others.length - 1 ? [h('b', heads[i + 1]?.children ?? []), ' ', ...cell.children] : cell.children)])),
        ]))))
      },
    },
  }]
}

/** All with that name within one. */
function elements(node: Readonly<Element>, name: string): Readonly<Element>[] {
  return node.children.flatMap(child => (child.type !== 'element' ? [] : child.tagName === name ? [child] : elements(child, name)))
}
