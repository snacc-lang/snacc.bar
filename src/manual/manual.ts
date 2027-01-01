import type { Heading, RootContent } from 'mdast'
import { checkout } from '../site/checkout'
import { words } from '../site/words'
import { all, CODES, TITLE, type Code } from './codes'
import { addresses, crawl, isPage, links, plain, span, target, TEXTS, type Guide } from './guides'
import { library, slug, type Module } from './library'

/** A place in the contents: a page, or a heading of one with pages below it. `to` is its address, and `about` what the page above says of it. */
export type Part = { title: string; to: string; file?: string; about?: string | undefined; parts: Part[] }

/** What somebody may come from. A program in one of these stands beside the one in snacc that comes next. */
const OTHERS = new Set(['rust', 'go', 'python', 'c'])

/** The guides to the tools, below which the codes stand. */
const TOOLS = 'docs/tools/README.md'

/** The docs and the library of a checkout as one: what there is, where it is on the site, and in which order. */
export class Manual {
  /** Headings of a guide about a module that would have the name of something in it, and what they have instead. */
  private readonly moved = new Map<Heading, string>()

  private constructor(
    readonly guides: Map<string, Guide>,
    readonly modules: Map<string, Module>,
    readonly codes: Code[],
  ) {
    for (const guide of guides.values()) {
      const module = this.about(guide)
      const taken = new Set(module && [...module.types, ...module.functions, ...module.values].map(({ name }) => name))
      for (const [heading, id] of guide.ids) if (taken.has(id)) this.moved.set(heading, `about-${id}`)
      for (const [name, id] of guide.names) if (taken.has(id)) guide.names.set(name, `about-${id}`)
    }
  }

  static async read() {
    return new Manual(crawl(checkout), ...(await Promise.all([library(), all()])))
  }

  /** The module that a guide is about, which its title says. Both are one page. */
  about = (guide: Guide) => this.modules.get(guide.title)

  /** The guides about a module, the one that is linked first in front. */
  of = (module: Module) => [...this.guides.values()].filter(guide => guide.title === module.name)

  /** Where a guide is on the site. */
  place = (guide: Guide) => {
    const module = this.about(guide)
    return module ? slug(module.name) : guide.slug
  }

  /** The address on the site of what a guide links to. */
  address(from: string, url: string): string | undefined {
    const to = target(from, url)
    if (to?.file.startsWith(TEXTS)) return this.area(to.file.slice(TEXTS.length).replace(/\.md$/, ''))
    if (to && !isPage(to.file)) return `${words.source}/blob/main/${to.file}`
    const guide = to && this.guides.get(to.file)
    if (!to || !guide) return undefined
    return `/${this.place(guide)}/${to.part ? `#${guide.names.get(to.part) ?? to.part}` : ''}`
  }

  /** Where the page of codes has those of a file, such as `checks/cost` or `type/values`. */
  private area(file: string): string {
    const areas = new Set(this.codes.map(({ code }) => code.split('.')[0]))
    const [area] = file.split('/').toReversed().filter(part => areas.has(part))
    return `/${CODES}/${area ? `#${area}` : ''}`
  }

  /** The Markdown of a guide behind its title, with the addresses of the site. `instead` has what stands in the place of a block. */
  body(guide: Guide, instead: (block: RootContent) => string | undefined = () => undefined): string {
    let [out, at] = ['', guide.tree.children[0] ? span(guide.tree.children[0])[1] : 0]
    const put = (from: number, to: number, text: string) => {
      out += guide.text.slice(at, from) + text
      at = to
    }
    const blocks = guide.tree.children.slice(1)
    for (const [i, block] of blocks.entries()) {
      const [start, end] = span(block)
      const isOther = (one: RootContent | undefined) => one?.type === 'code' && OTHERS.has(one.lang ?? '')
      if (isOther(block)) {
        if (blocks[i + 1]?.type !== 'code') throw new Error(`${guide.file} has a program in another language with none in snacc behind it`)
        put(start, start, '<div class="versus">\n\n')
      }
      if (isOther(blocks[i - 1])) put(end, end, '\n\n</div>')
      const other = instead(block)
      const name = block.type === 'heading' && this.moved.get(block)
      if (other !== undefined) put(...span(block), other)
      else if (name) put(span(block)[1], span(block)[1], ` {#${name}}`)
      else for (const link of links(block)) {
        const to = this.address(guide.file, link.url)
        const [first, last] = span(link)
        const url = guide.text.lastIndexOf(`](${link.url}`, last) + 2
        if (url < first) throw new Error(`${guide.file} has a link to ${link.url} that is written in no known way`)
        if (to) put(url, url + link.url.length, to)
      }
    }
    return (out + guide.text.slice(at)).trim()
  }

  /** The address of what code within a text names: a module, or a name with its module in front, such as `maps.Map`. */
  named(code: string): string | undefined {
    if (this.modules.has(code)) return `/${slug(code)}/`
    if (this.codes.some(one => one.code === code)) return `/${CODES}/#${code}`
    const dot = code.lastIndexOf('.')
    const [front, name] = [code.slice(0, dot), code.slice(dot + 1)]
    for (const module of dot > 0 ? this.modules.values() : []) {
      if (module.name !== front && !module.name.endsWith(`.${front}`)) continue
      if ([...module.types, ...module.functions, ...module.values].some(entry => entry.name === name)) return `/${slug(module.name)}/#${name}`
    }
    return undefined
  }

  /** The contents, as the start of the docs and the index pages below it have them. */
  contents(): Part[] {
    return this.start().leads.flatMap(file => {
      const guide = this.guides.get(file)
      return guide ? [this.part(guide)] : []
    })
  }

  start(): Guide {
    const [start] = this.guides.values()
    if (!start) throw new Error('there are no docs')
    return start
  }

  /** What a guide lists stands below it, if it is an index: the README of a directory, with the pages of that directory. */
  private part(guide: Guide, above?: Guide): Part {
    const parts: Part[] = []
    const seen = new Set<string>()
    let heading: Part | undefined
    for (const node of guide.file.endsWith('README.md') && guide !== this.start() ? guide.tree.children : []) {
      if (node.type === 'heading' && node.depth === 2) parts.push((heading = { title: plain(node), to: `/${this.place(guide)}/#${this.moved.get(node) ?? guide.ids.get(node)}`, parts: [] }))
      for (const { file, about } of listed(guide.file, node)) {
        const below = this.guides.get(file)
        if (!below || below === guide || below === above || seen.has(file) || !file.startsWith(guide.file.replace('README.md', ''))) continue
        seen.add(file)
        ;(heading?.parts ?? parts).push({ ...this.part(below, guide), about })
      }
    }
    const there = parts.filter(part => part.file || part.parts.length > 0)
    if (guide.file === TOOLS) there.push({ title: TITLE, to: `/${CODES}/`, parts: [] })
    return { title: guide.title, to: `/${this.place(guide)}/`, file: guide.file, parts: there }
  }
}

/** The pages that a table or a list has, each with what is said of it there. */
export function listed(from: string, node: RootContent): { file: string; about: string | undefined }[] {
  const rows = node.type === 'table' ? node.children.slice(1) : node.type === 'list' ? node.children : []
  return rows.flatMap(row => {
    const second = row.type === 'tableRow' ? row.children[1] : undefined
    const about = second && plain(second)
    const first = row.type === 'tableRow' ? row.children[0] : undefined
    const urls = first ? addresses(first) : addresses(row).slice(0, 1)
    return urls.flatMap(url => {
      const to = target(from, url)
      return to ? [{ file: to.file, about }] : []
    })
  })
}
