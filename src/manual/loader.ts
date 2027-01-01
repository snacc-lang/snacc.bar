import type { Loader } from 'astro/loaders'
import { words } from '../site/words'
import { CODES, explained, TITLE } from './codes'
import { entrance } from './entrance'
import { HOME, slug } from './library'
import { Manual } from './manual'
import { reference, sentence } from './reference'

/** Letters of a description, of which most searches show fewer. */
const LONGEST = 200

type Page = { id: string; data: { title: string; description: string; module?: true; template?: 'splash'; lead?: string; editUrl: string | false; tableOfContents?: false | { minHeadingLevel: number; maxHeadingLevel: number } }; body: string }

/** The docs and the library of a checkout of snacc as pages of the manual. */
export function manualLoader(): Loader {
  return {
    name: 'snacc-manual',
    async load({ store, parseData, renderMarkdown, generateDigest, config }) {
      const manual = await Manual.read()
      store.clear()
      const all = pages(manual)
      for (const { id, data: plain, body } of all) {
        const above = all.find(page => page.id === id.slice(0, id.lastIndexOf('/')))
        const same = all.filter(page => page.data.title === plain.title).length > 1
        const data = { ...plain, full: same && above ? `${plain.title}: ${above.data.title}` : plain.title }
        const filePath = `src/content/docs/${id}.md`
        store.set({
          id,
          data: await parseData({ id, data, filePath }),
          body,
          filePath,
          digest: generateDigest(body),
          rendered: await renderMarkdown(body, { fileURL: new URL(filePath, config.root) }),
        })
      }
    },
  }
}

export function pages(manual: Manual): Page[] {
  const source = (file: string) => `${words.source}/edit/main/${file}`
  const guides = [...manual.guides.values()].filter(guide => !manual.about(guide))
  const [start, ...rest] = guides
  if (!start) throw new Error('there are no docs')
  const modules = [...manual.modules.values()]
  return [
    { id: start.slug, data: { title: words.page.manual.title, description: words.page.manual.about ?? '', template: 'splash', lead: words.page.manual.about ?? '', editUrl: source(start.file), tableOfContents: false }, body: entrance(manual) },
    ...rest.map(guide => ({ id: guide.slug, data: { title: guide.title, description: short(guide.about || `${guide.title}.`), editUrl: source(guide.file) }, body: manual.body(guide) })),
    ...modules.map(module => {
      const [guide] = manual.of(module)
      const about = sentence(module.about)
      return { id: slug(module.name), data: { title: module.name, description: short(about), module: true, ...(guide ? {} : { lead: about }), editUrl: source(guide?.file ?? `${HOME}/${module.file}`) }, body: reference(manual, module) }
    }),
    { id: CODES, data: { title: TITLE, description: 'Every code of an error, a panic or a check of snacc, what it means, and a program that gets it.', editUrl: false, tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 2 } }, body: explained(manual.codes) },
    ...directories(modules.map(({ name }) => name)).map((name): Page => ({
      id: slug(name),
      data: { title: name, description: `All modules of ${name}, each with what it is for.`, editUrl: false },
      body: modules.filter(module => module.name.startsWith(`${name}.`)).map(module => `- [\`${module.name}\`](/${slug(module.name)}/): ${sentence(module.about)}`).join('\n'),
    })),
  ]
}

/** What has modules below it and is none itself, such as `std`. */
function directories(names: string[]): string[] {
  const all = names.flatMap(name => name.split('.').map((_, i, parts) => parts.slice(0, i).join('.')).filter(Boolean))
  return [...new Set(all)].filter(name => !names.includes(name))
}

/** As many of its sentences as fit, or as much of the first. */
export function short(text: string): string {
  const flat = text.replaceAll('`', '').replace(/\s+/g, ' ').replace(/:$/, '.')
  if (flat.length <= LONGEST) return flat
  const ends = [...flat.slice(0, LONGEST + 2).matchAll(/\. (?=[A-Z])/g)].map(({ index }) => index + 1)
  return ends.length > 0 ? flat.slice(0, ends.at(-1)) : `${flat.slice(0, LONGEST).replace(/[\s,;:]+\S*$/, '')} ..`
}
