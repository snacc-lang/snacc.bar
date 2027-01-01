import { satteriHeadingIdsPlugin } from '@astrojs/markdown-satteri'
import type { HastPluginEntry, MdastPluginDefinition, MdastPluginEntry } from 'satteri'
import { own } from './guides'
import { RUNS } from '../play/opened'
import { isWhole } from '../play/whole'
import type { Manual } from './manual'

/** The languages of blocks that are snacc: those without a name, and the programs that the suite of snacc runs. */
const PART = 'parts'
const SNACC = new Set(['', 'snacc', 'sn', 'test', 'tests', PART, 'wrong'])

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
  }]
}
