import type { StarlightUserConfig } from '@astrojs/starlight/types'
import { slug } from './library'
import type { Manual, Part } from './manual'

/** The guides to the modules. */
const LIBRARY = 'docs/library/README.md'

type Item = NonNullable<StarlightUserConfig['sidebar']>[number]

/** The contents of the manual beside every page. An index is the first page of its group, and only the group of the page is open. */
export function sidebar(manual: Manual): Item[] {
  const tops = [...new Set([...manual.modules.keys()].map(name => name.split('.')[0] ?? name))]
  const modules: Item = { label: 'All modules', collapsed: true, items: tops.map(name => ({ label: name, link: `/${slug(name)}/` })) }
  // Behind the guides about them.
  return manual.contents().flatMap(part => (part.file === LIBRARY ? [item(part), modules] : [item(part)]))
}

function item(part: Part): Item {
  if (part.parts.length === 0) return { label: part.title, link: part.to }
  const own: Item[] = part.file ? [{ label: 'Overview', link: part.to }] : []
  return { label: part.title, collapsed: true, items: [...own, ...part.parts.map(below => item(below))] }
}
