import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { words } from '../src/site/words'
import { attribute, DIST, files, Page, read, refused, silences } from './page'

const pages = files.map(file => ({ file, page: read(file) }))
const policy = /Content-Security-Policy: (.*)/.exec(readFileSync(join(DIST, '_headers'), 'utf8'))?.[1] ?? ''
const of = (page: Page, by: string, name: string) => page.elements.find(one => attribute(one, by) === name)
/** What is the same on more than one page. */
const twice = (values: (string | undefined)[]) => values.filter((value, i) => values.indexOf(value) !== i)

test('each page says what it is', () => {
  expect(pages.length).toBeGreaterThan(200)
  expect(pages.flatMap(({ file, page }) => silences(page).map(fault => `${file} ${fault}`))).toEqual([])
})

test('no two pages say the same of themselves', () => {
  expect(twice(pages.map(({ page }) => page.texts('title')[0]))).toEqual([])
  const found = pages.map(({ page }) => of(page, 'rel', 'canonical')).filter(one => one !== undefined)
  expect(twice(found.map(one => attribute(one, 'href')))).toEqual([])
  expect(twice(['a', 'b', 'a'])).toEqual(['a'])
})

test('the picture of each page is there', () => {
  const pictures = pages.map(({ page }) => of(page, 'property', 'og:image')).filter(one => one !== undefined).map(one => attribute(one, 'content') ?? '')
  expect(pictures.length).toBe(pages.length - 1)
  expect(pictures.filter(address => !address.startsWith(`${words.address}/`) || !existsSync(join(DIST, address.slice(words.address.length))))).toEqual([])
})

test('the policy takes everything on the pages', () => {
  expect(pages.flatMap(({ file, page }) => refused(page, policy).map(fault => `${file} has ${fault}`))).toEqual([])
})

describe('a page is refused', () => {
  const { html } = read('index.html')
  const whole = html.slice(0, html.indexOf('</head>'))

  test.each([
    ['lang', / lang="en"/], ['title', /<title>[^<]*<\/title>/], ['description', /<meta name="description"[^>]*>/], ['canonical', /<link rel="canonical"[^>]*>/],
    ['og:image', /<meta property="og:image" [^>]*>/], ['twitter:card', /<meta name="twitter:card"[^>]*>/], ['facts', /<script type="application\/ld\+json">.*?<\/script>/s], ['manifest', /<link rel="manifest"[^>]*>/],
  ])('without %s, and with two of it', (name, tag) => {
    const [found = ''] = tag.exec(whole) ?? []
    expect(found).not.toBe('')
    expect(silences(new Page(whole.replace(tag, '')))).toEqual([`lacks ${name}`])
    if (name !== 'lang') expect(silences(new Page(whole + found))).toEqual([`says ${name} twice`])
  })

  test.each([
    '<p style="color: red">', '<style>p { color: red }</style>', '<script>alert(1)</script>', '<p onclick="go()">', '<script src="https://example.org/a.js"></script>', '<img src="//example.org/a.png">',
  ])('with %s', bad => {
    expect(refused(new Page(html.replace('</body>', bad)), policy)).toHaveLength(1)
  })
})
