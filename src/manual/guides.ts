import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, dirname, join, normalize } from 'node:path'
import GithubSlugger from 'github-slugger'
import type { Heading, Link, Nodes, PhrasingContent, Root } from 'mdast'
import { markdownToMdast } from 'satteri'

/** A page of Markdown in the checkout, and where what it links to is on the site. */
export type Guide = {
  file: string
  slug: string
  title: string
  about: string
  /** The Markdown, with its title. */
  text: string
  tree: Root
  /** The files it links to, in their order. */
  leads: string[]
  /** The name that each heading has here. */
  ids: Map<Heading, string>
  /** That name behind each that a link may use: the slug that a forge makes of it, and itself. */
  names: Map<string, string>
}

const START = 'docs/README.md'

/** The start of the docs and all that it leads to, in the order in which they are first linked. A link to a page that is not there is an error. */
export function crawl(checkout: string): Map<string, Guide> {
  const found = new Map<string, Guide>()
  const wrong: string[] = []
  const asked = [START]
  for (const file of asked) {
    const guide = read(checkout, file)
    found.set(file, guide)
    for (const to of guide.leads) {
      if (!existsSync(join(checkout, to))) wrong.push(`${file} links to ${to}, which is not there`)
      else if (isPage(to) && !asked.includes(to)) asked.push(to)
    }
  }
  for (const guide of found.values()) {
    for (const url of addresses(guide.tree)) {
      const { file, part } = target(guide.file, url) ?? {}
      const there = file === undefined ? undefined : found.get(file)
      if (part && there && !there.names.has(part)) wrong.push(`${guide.file} links to ${url}, and no heading there has that name`)
    }
  }
  if (wrong.length > 0) throw new Error(wrong.join('\n'))
  return found
}

function read(checkout: string, file: string): Guide {
  const whole = existsSync(join(checkout, file)) ? readFileSync(join(checkout, file), 'utf8') : listing(join(checkout, dirname(file)))
  const tree = markdownToMdast(whole, { position: true })
  const first = tree.children[0]
  if (first?.type !== 'heading' || first.depth !== 1) throw new Error(`${file} does not begin with its title`)
  const about = tree.children.find(node => node.type === 'paragraph')
  return {
    file,
    slug: slugged(file),
    title: plain(first),
    about: about ? plain(about) : '',
    text: whole,
    tree,
    leads: [...new Set(addresses(tree).flatMap(url => target(file, url)?.file ?? []))],
    ...named(tree),
  }
}

/** What a directory without a page of its own has instead. */
function listing(dir: string) {
  const pages = readdirSync(dir).filter(name => name.endsWith('.md')).toSorted()
  return `# ${basename(dir)}\n\n${pages.map(name => `- [${basename(name, '.md')}](${name})`).join('\n')}\n`
}

/** `docs/library/README.md` is at `manual/library`, and what is not in `docs` keeps its path. */
function slugged(file: string) {
  const path = file.replace(/^docs\//, '').replace(/(^|\/)README\.md$|\.md$/, '')
  return ['manual', path.toLowerCase()].filter(Boolean).join('/')
}

/** Where a link leads to in the checkout. Nowhere, if it leads out of it. */
export function target(from: string, url: string): { file: string; part: string } | undefined {
  if (/^[a-z]+:|^\//.test(url)) return undefined
  const [path = '', part = ''] = url.split('#')
  if (!path) return { file: from, part }
  const file = normalize(join(dirname(from), path))
  return { file: path.endsWith('/') ? join(file, 'README.md') : file, part }
}

/** Where the texts of the codes are, which one page of the manual has all of. */
export const TEXTS = 'compiler/check/codes/'

/** Whether a file is a page of the manual. Another one, such as an example, is only linked. */
export const isPage = (file: string) => file.endsWith('.md') && !file.startsWith(TEXTS)

/** A heading that is nothing but code is named by that code, such as `change.name.immutable`. */
export function own(heading: Heading): string | undefined {
  const [only, ...others] = heading.children
  return only?.type === 'inlineCode' && others.length === 0 ? only.value : undefined
}

function named(tree: Root) {
  const slugger = new GithubSlugger()
  const [ids, names] = [new Map<Heading, string>(), new Map<string, string>()]
  for (const node of tree.children) {
    if (node.type !== 'heading') continue
    const slug = slugger.slug(plain(node))
    const name = own(node) ?? slug
    ids.set(node, name)
    names.set(slug, name).set(name, name)
  }
  return { ids, names }
}

export function plain(node: Nodes | PhrasingContent): string {
  if ('children' in node) return node.children.map(plain).join('')
  return 'value' in node ? node.value.replaceAll('\n', ' ') : node.type === 'break' ? ' ' : ''
}

export function links(node: Nodes): Link[] {
  if (node.type === 'link') return [node]
  return 'children' in node ? node.children.flatMap(links) : []
}

export const addresses = (node: Nodes) => links(node).map(link => link.url)

/** The part of the text that a node stands in, from the first to behind the last letter. */
export function span(node: Nodes): [number, number] {
  const [from, to] = [node.position?.start.offset, node.position?.end.offset]
  if (from === undefined || to === undefined) throw new Error(`a ${node.type} has no place`)
  return [from, to]
}
