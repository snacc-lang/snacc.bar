import { defineRouteMiddleware, type StarlightRouteData } from '@astrojs/starlight/route-data'
import { getCollection } from 'astro:content'
import GithubSlugger from 'github-slugger'

type Entries = StarlightRouteData['sidebar']
const isThere = (entries: Entries): boolean => entries.some(one => (one.type === 'link' ? one.isCurrent : isThere(one.entries)))

const slugged = (text: string) => new GithubSlugger().slug(text)

/** Of a part that the page is not in, only what stands right below it. The headings of an index lead to their place in it. */
function folded(entries: Entries): Entries {
  return entries.map(part => {
    if (part.type === 'link' || isThere([part])) return part
    const [index] = part.entries
    return {
      ...part,
      entries: part.entries.map(one => (one.type === 'link' || index?.type !== 'link' ? one : { type: 'link', label: one.label, href: `${index.href}#${slugged(one.label)}`, isCurrent: false, badge: undefined, attrs: {} })),
    }
  })
}

/** What the contents do not have, as most modules, is shown with what is beside it, since all of it on every page would be more than the page. */
export const onRequest = defineRouteMiddleware(async context => {
  const route = context.locals.starlightRoute
  route.sidebar = folded(route.sidebar)
  const { entry, sidebar, pagination } = route
  const pages = await getCollection('docs')
  const title = (id: string) => pages.find(page => page.id === id)?.data.title
  // An index is called an overview in its group, and says nothing on its own.
  for (const link of [pagination.prev, pagination.next]) if (link) link.label = title(link.href.replaceAll(/^\/|\/$/g, '')) ?? link.label
  if (isThere(sidebar)) return
  const above = entry.id.slice(0, entry.id.lastIndexOf('/') + 1)
  const beside = pages.filter(({ id }) => id.startsWith(above) && !id.slice(above.length).includes('/')).toSorted((a, b) => (a.id < b.id ? -1 : 1))
  if (beside.length < 2) return
  const short = (name: string) => (entry.data.lead === undefined ? name : (name.split('.').at(-1) ?? name))
  sidebar.push({
    type: 'group',
    label: title(above.slice(0, -1)) ?? above.split('/').slice(1, -1).join('/'),
    collapsed: false,
    badge: undefined,
    entries: beside.map(({ id, data }) => ({ type: 'link', label: short(data.title), href: `/${id}/`, isCurrent: id === entry.id, badge: undefined, attrs: {} })),
  })
})
