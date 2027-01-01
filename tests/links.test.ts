import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { words } from '../src/site/words'
import { attribute, DIST, files, Page, read } from './page'

const pages = new Map(files.map(file => [`/${file.replace(/index\.html$/, '')}`, read(file)]))
const names = new Map([...pages].map(([path, page]) => [path, new Set(page.elements.map(one => attribute(one, 'id')))]))

const isFile = (path: string) => statSync(join(DIST, decodeURIComponent(path)), { throwIfNoEntry: false })?.isFile() ?? false
/** Names of operators are not always encoded, and a browser takes them as they are. */
const part = (hash: string) => {
  try {
    return decodeURIComponent(hash)
  } catch {
    return hash
  }
}

/** The links that lead nowhere on the site: to no page and no file, or to a part that the page does not have. */
function dead(from: string, page: Page): string[] {
  return page.all('a').map(one => attribute(one, 'href') ?? '').filter(href => {
    if (/^[a-z]+:/.test(href)) return false
    const { pathname, hash } = new URL(href, `${words.address}${from}`)
    const there = names.get(pathname)
    if (!there) return !isFile(pathname)
    // A link to the playground has a program there, which its own tests read.
    if (pathname === '/play/' && hash.startsWith('#code=')) return false
    return hash !== '' && hash !== '#' && !there.has(part(hash.slice(1)))
  })
}

test('no link is dead', () => {
  expect([...pages].flatMap(([path, page]) => dead(path, page).map(to => `${path} to ${to}`))).toEqual([])
})

test('a dead link is found', () => {
  expect(dead('/', new Page('<a href="/nowhere/">a</a><a href="#nothing">b</a><a href="/manual/tour">c</a><a href="/manual/tour/">d</a><a href="#start">e</a>'))).toEqual(['/nowhere/', '#nothing', '/manual/tour'])
})

/** The rules whose target is no page, or that stand in the way of one. */
function astray(rules: string): string[] {
  return rules.split('\n').filter(line => line.startsWith('/')).filter(line => {
    const [from = '', to = ''] = line.split(' ')
    const target = to.split('#')[0] ?? ''
    return pages.has(`${from}/`) || pages.has(from) || (target.startsWith('/') && !pages.has(target) && !isFile(target))
  })
}

test('each old address leads to a page', () => {
  const rules = readFileSync(join(DIST, '_redirects'), 'utf8')
  expect(astray(rules)).toEqual([])
  // The host reads no more than these.
  expect(rules.split('\n').length).toBeLessThan(2000)
  expect(astray('/old /manual/nowhere/ 301\n/manual/tour /manual/ 301')).toHaveLength(2)
})

/** The rules that the host leaves out: from the first with a star on it counts all as such, and takes 100 of them. */
const dropped = (rules: string) => {
  const all = rules.split('\n').filter(line => line.startsWith('/'))
  const star = all.findIndex(line => line.split(' ')[0]?.includes('*'))
  return star < 0 ? [] : all.slice(star + 100)
}

test('the host takes every old address', () => {
  expect(dropped(readFileSync(join(DIST, '_redirects'), 'utf8'))).toEqual([])
  expect(dropped(`/a/* /b/ 301\n${'/c /d/ 301\n'.repeat(100)}`)).toHaveLength(1)
})

test('only the source of snacc is linked on GitHub', () => {
  const others = (all: Iterable<Page>) => [...all].flatMap(page => page.all('a')).map(one => attribute(one, 'href') ?? '').filter(to => to.startsWith('https://github.com/') && to !== words.source && !to.startsWith(`${words.source}/`))
  expect(others(['/', '/pictures/'].flatMap(path => pages.get(path) ?? []))).toEqual([])
  expect(others([new Page('<a href="https://github.com/somebody/snacc">a</a>')])).toHaveLength(1)
})
