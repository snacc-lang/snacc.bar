import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { AstroIntegration } from 'astro'
import { defaultTreeAdapter as tree, html, parse, serialize, type DefaultTreeAdapterTypes } from 'parse5'

type Element = DefaultTreeAdapterTypes.Element

/** What the search needs: its index is a program in WebAssembly, that a worker reads with `fetch`. */
const SEARCH = { script: "'wasm-unsafe-eval'", rest: "connect-src 'self'; worker-src 'self'" }

/** A style that sets variables and nothing else. */
const VARIABLES = /^(\s*--[\w-]+:[^;]*;?)+$/

const digest = (text: string) => createHash('sha256').update(text).digest('base64')
const hashed = (texts: Set<string>) => [...texts].map(digest).toSorted().map(hash => ` 'sha256-${hash}'`).join('')

/**
 * Writes the policy of `_headers` for what the pages have: the hash of each script and each style that stands within one.
 * Styles that only set variables, as each token of code has them, become classes of one sheet, since a policy cannot allow them by the thousand and a page is smaller so.
 */
export function policy(): AstroIntegration {
  return {
    name: 'snacc-policy',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const root = fileURLToPath(dir)
        const [scripts, styles, attributes, classes] = [new Set<string>(), new Set<string>(), new Set<string>(), new Map<string, string>()]
        const pages = new Map<string, { page: DefaultTreeAdapterTypes.Document; named: boolean }>()
        for (const file of (await readdir(root, { recursive: true })).filter(name => name.endsWith('.html'))) {
          const page = parse(await readFile(join(root, file), 'utf8'))
          let named = false
          for (const element of elements(page)) {
            if (isInline(element)) (element.tagName === 'style' ? styles : scripts).add(element.childNodes.map(child => (tree.isTextNode(child) ? child.value : '')).join(''))
            const style = element.attrs.find(({ name }) => name === 'style')
            if (!style) continue
            if (!VARIABLES.test(style.value)) {
              attributes.add(style.value)
              continue
            }
            const name = classes.get(style.value) ?? `var-${classes.size.toString(36)}`
            classes.set(style.value, name)
            named = true
            const other = element.attrs.find(attribute => attribute.name === 'class')
            element.attrs = element.attrs.filter(attribute => attribute !== style && attribute !== other)
            element.attrs.push({ name: 'class', value: [name, other?.value].filter(Boolean).join(' ') })
          }
          pages.set(file, { page, named })
        }
        const sheet = [...classes].map(([style, name]) => `.${name}{${style}}`).join('\n')
        const address = `/_astro/variables.${createHash('sha256').update(sheet).digest('hex').slice(0, 8)}.css`
        await writeFile(join(root, address), sheet)
        for (const [file, { page, named }] of pages) {
          const head = [...elements(page)].find(({ tagName }) => tagName === 'head')
          if (named && head) tree.appendChild(head, tree.createElement('link', html.NS.HTML, [{ name: 'rel', value: 'stylesheet' }, { name: 'href', value: address }]))
          await writeFile(join(root, file), serialize(page))
        }
        const rules = [
          "default-src 'none'",
          `script-src 'self' ${SEARCH.script}${hashed(scripts)}`,
          `style-src 'self'${hashed(styles)}${attributes.size > 0 ? ` 'unsafe-hashes'${hashed(attributes)}` : ''}`,
          "img-src 'self' data:; font-src 'self'; manifest-src 'self'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'",
          SEARCH.rest,
        ].join('; ')
        const headers = join(root, '_headers')
        const text = await readFile(headers, 'utf8')
        if (!text.includes('POLICY')) throw new Error('public/_headers has no place for the policy')
        await writeFile(headers, text.replace('POLICY', rules))
      },
    },
  }
}

function* elements(node: DefaultTreeAdapterTypes.ParentNode): Generator<Element> {
  for (const child of node.childNodes) {
    if (!tree.isElementNode(child)) continue
    yield child
    yield* elements(child)
  }
}

function isInline({ tagName, attrs }: Element) {
  const of = (name: string) => attrs.find(attribute => attribute.name === name)?.value
  return tagName === 'style' || (tagName === 'script' && of('src') === undefined && of('type') !== 'application/ld+json')
}
