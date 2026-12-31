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

/** A module that the contents do not have is shown with those beside it, since all of them on every page would be more than the page. */
export const onRequest = defineRouteMiddleware(async context => {
  const route = context.locals.starlightRoute
  route.sidebar = folded(route.sidebar)
  const { entry, sidebar } = route
  if (entry.data.lead === undefined || isThere(sidebar)) return
  const above = entry.id.slice(0, entry.id.lastIndexOf('/') + 1)
  const beside = (await getCollection('docs', ({ id }) => id.startsWith(above) && !id.slice(above.length).includes('/'))).toSorted((a, b) => (a.id < b.id ? -1 : 1))
  sidebar.push({
    type: 'group',
    label: above.split('/').slice(1, -1).join('.'),
    collapsed: false,
    badge: undefined,
    entries: beside.map(({ id, data }) => ({ type: 'link', label: data.title.split('.').at(-1) ?? data.title, href: `/${id}/`, isCurrent: id === entry.id, badge: undefined, attrs: {} })),
  })
})
