import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { defaultTreeAdapter as tree, parse, type DefaultTreeAdapterTypes } from 'parse5'

type Element = DefaultTreeAdapterTypes.Element

export const DIST = 'dist'
if (!existsSync(DIST)) throw new Error('the tests look at the built site: run `pnpm build` first')
/** Every page that was built, as its path in `dist`. */
export const files = readdirSync(DIST, { recursive: true, encoding: 'utf8' }).filter(name => name.endsWith('.html')).toSorted()
export const read = (file: string) => new Page(readFileSync(join(DIST, file), 'utf8'))

export class Page {
  readonly elements: Element[]

  constructor(readonly html: string) {
    this.elements = [...within(parse(html))]
  }

  /** The elements with a name, and with a class if there is one: `pre.output`. */
  all(selector: string): Element[] {
    const [name, of] = selector.split('.')
    return this.elements.filter(one => one.tagName === name && (of === undefined || (attribute(one, 'class') ?? '').split(' ').includes(of)))
  }

  texts = (selector: string) => this.all(selector).map(text)
}

export const attribute = (element: Element, name: string) => element.attrs.find(one => one.name === name)?.value

/** The text of an element. A listing has a `span` for each line. */
export function text(element: Element): string {
  const numbered = (attribute(element, 'class') ?? '').split(' ').includes('listing')
  return element.childNodes.map(node => (tree.isTextNode(node) ? node.value : tree.isElementNode(node) ? text(node) : '')).join(numbered ? '\n' : '')
}

function* within(node: DefaultTreeAdapterTypes.ParentNode): Generator<Element> {
  for (const child of node.childNodes) {
    if (!tree.isElementNode(child)) continue
    yield child
    yield* within(child)
  }
}

/** What a page has to say of itself: a name for each, and how its tag is known. */
const HEAD: Record<string, (element: Element) => boolean> = {
  charset: one => attribute(one, 'charset') === 'utf-8',
  viewport: meta('name', 'viewport'),
  title: one => one.tagName === 'title' && text(one).trim() !== '' && one.namespaceURI.endsWith('xhtml'),
  description: meta('name', 'description'),
  icon: one => attribute(one, 'rel') === 'icon' && attribute(one, 'type') === 'image/svg+xml',
  touch: one => attribute(one, 'rel') === 'apple-touch-icon',
  manifest: one => attribute(one, 'rel') === 'manifest',
}
const FOUND: typeof HEAD = {
  canonical: one => attribute(one, 'rel') === 'canonical',
  ...Object.fromEntries(['type', 'url', 'site_name', 'title', 'description', 'image', 'image:type', 'image:width', 'image:height', 'image:alt'].map(name => [`og:${name}`, meta('property', `og:${name}`)])),
  'twitter:card': meta('name', 'twitter:card'),
  facts: one => attribute(one, 'type') === 'application/ld+json',
}

function meta(by: string, name: string) {
  return (one: Element) => one.tagName === 'meta' && attribute(one, by) === name && (attribute(one, 'content') ?? '') !== ''
}

/** What a page fails to say of itself, or says twice. One for lost addresses is not to be found, so it says less. */
export function silences(page: Page): string[] {
  const lost = page.elements.some(one => attribute(one, 'name') === 'robots' && attribute(one, 'content') === 'noindex')
  const faults = page.elements.some(one => one.tagName === 'html' && attribute(one, 'lang')) ? [] : ['lacks lang']
  for (const [name, is] of Object.entries(lost ? HEAD : { ...HEAD, ...FOUND })) {
    const times = page.elements.filter(is).length
    if (times !== 1) faults.push(times === 0 ? `lacks ${name}` : `says ${name} twice`)
  }
  return faults
}

/** What the policy of the site would refuse on a page. */
export function refused(page: Page, policy: string): string[] {
  const rules = new Map(policy.split(';').map(rule => rule.trim().split(/\s+/)).map(([name = '', ...sources]) => [name, sources]))
  const allows = (rule: string, content: string) => rules.get(rule)?.includes(`'sha256-${createHash('sha256').update(content).digest('base64')}'`) ?? false
  const faults: string[] = []
  for (const one of page.elements) {
    const [type, src, style] = [attribute(one, 'type'), attribute(one, 'src'), attribute(one, 'style')]
    if (one.tagName === 'script' && type !== 'application/ld+json' && src === undefined && !allows('script-src', text(one))) faults.push(`the script ${text(one).slice(0, 60)}`)
    if (one.tagName === 'style' && !allows('style-src', text(one))) faults.push(`the style ${text(one).slice(0, 60)}`)
    if (style !== undefined && !(rules.get('style-src')?.includes("'unsafe-hashes'") && allows('style-src', style))) faults.push(`the attribute style="${style.slice(0, 60)}"`)
    faults.push(...one.attrs.filter(({ name }) => name.startsWith('on')).map(({ name }) => `the attribute ${name}`))
    const loads = [src, one.tagName === 'link' && /stylesheet|preload|icon|manifest/.test(attribute(one, 'rel') ?? '') ? attribute(one, 'href') : undefined]
    faults.push(...loads.filter(to => to !== undefined && /^(https?:)?\/\//.test(to)).map(to => `the file ${to}`))
  }
  return faults
}
