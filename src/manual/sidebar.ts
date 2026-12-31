import type { StarlightUserConfig } from '@astrojs/starlight/types'
import { slug } from './library'
import type { Manual, Part } from './manual'

type Item = NonNullable<StarlightUserConfig['sidebar']>[number]

/** The contents of the manual beside every page. An index is the first page of its group, and only the group of the page is open. */
export function sidebar(manual: Manual): Item[] {
  const tops = [...new Set([...manual.modules.keys()].map(name => name.split('.')[0] ?? name))]
  return [...manual.contents().map(part => item(part)), { label: 'Reference', collapsed: true, items: tops.map(name => ({ label: name, link: `/${slug(name)}/` })) }]
}

function item(part: Part): Item {
  if (part.parts.length === 0) return { label: part.title, link: part.to }
  const own: Item[] = part.file ? [{ label: 'Overview', link: part.to }] : []
  return { label: part.title, collapsed: true, items: [...own, ...part.parts.map(below => item(below))] }
}
