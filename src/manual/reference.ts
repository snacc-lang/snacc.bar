import { hastToHtml } from 'satteri'
import { h } from 'hastscript'
import { words } from '../site/words'
import { HOME, slug, type Entry, type Module } from './library'
import type { Manual } from './manual'
import { signature } from './signature'

/** The page of a module as Markdown: what its guide says, an overview, and then each of its names. */
export function reference(manual: Manual, module: Module): string {
  const [guide, ...more] = manual.of(module)
  const below = [...manual.modules.values()].filter(({ name }) => name.startsWith(`${module.name}.`))
  const others = [...module.methods].filter(([type]) => !module.types.some(entry => entry.name === type))
  const show = (depth: number) => (entry: Entry) => described(manual, module, entry, depth)
  return [
    guide ? manual.body(guide) : module.name === 'core' ? '' : `\`\`\`snacc\nuse ${module.name}\n\`\`\``,
    '## Reference',
    '<div class="overview">\n',
    table('Types', module.types),
    table('Functions', module.functions),
    ...others.map(([type, methods]) => table(`Methods of \`${type}\``, methods)),
    table('Constants', module.values),
    below.length > 0 ? `| Modules below | |\n|---|---|\n${below.map(({ name, about }) => row(`[\`${name}\`](/${slug(name)}/)`, about)).join('\n')}` : '',
    '\n</div>',
    ...titled('Types', module.types.map(entry => [show(3)(entry), ...(module.methods.get(entry.name) ?? []).map(show(4))].join('\n\n'))),
    ...titled('Functions', module.functions.map(show(3))),
    ...others.flatMap(([type, methods]) => titled(`Methods of ${type}`, methods.map(show(3)))),
    ...titled('Constants', module.values.map(show(3))),
    ...more.map(other => `## More examples\n\n${manual.body(other)}`),
  ].filter(Boolean).join('\n\n')
}

const titled = (title: string, parts: string[]) => (parts.length > 0 ? [`## ${title}`, ...parts] : [])

const row = (first: string, about: string) => `| ${first} | ${sentence(about).replaceAll('|', '\\|')} |`

const table = (title: string, entries: Entry[]) =>
  entries.length > 0 ? `| ${title} | |\n|---|---|\n${entries.map(({ name, doc }) => row(`[\`${name}\`](#${encodeURIComponent(name)})`, doc)).join('\n')}` : ''

function described(manual: Manual, module: Module, entry: Entry, depth: number): string {
  const lead = (type: string, front: string) => leads(manual, module, type, front)
  const source = h('a', { class: 'source', dataPagefindIgnore: '', href: `${words.source}/blob/main/${HOME}/${entry.at.file}#L${entry.at.line}`, ariaLabel: `Source of ${entry.name}` }, 'source')
  const head = hastToHtml(h('div', { class: 'says' }, [signature(entry.name, entry.says, lead), source]))
  return [`<section class="entry depth-${depth}">`, `${'#'.repeat(depth)} \`${entry.name}\``, head, entry.doc, '</section>'].filter(Boolean).join('\n\n')
}

/** Where a type in a signature is described: in the module in front of its dot, else in this one, else in `core`. */
function leads(manual: Manual, module: Module, type: string, front: string): string | undefined {
  const there = [...manual.modules.values()].filter(({ types }) => types.some(entry => entry.name === type))
  const home = there.find(({ name }) => name.split('.').at(-1) === front) ?? (front ? undefined : (there.find(it => it === module) ?? there.find(({ name }) => name === 'core')))
  return home && `/${slug(home.name)}/#${type}`
}

/** The first sentence. */
export function sentence(text: string): string {
  const flat = text.replaceAll('\n', ' ')
  // Behind `e.g.` the sentence goes on.
  const end = flat.search(/\. (?=[A-Z`])/)
  return end < 0 ? flat : flat.slice(0, end + 1)
}
