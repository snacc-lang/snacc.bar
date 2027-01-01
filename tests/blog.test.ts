import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { BLOG, FEED } from '../src/site/links'
import { folders, name } from '../src/site/posts'
import { words } from '../src/site/words'
import { attribute, DIST, files, read } from './page'

const inside = (folder: string) => (existsSync(folder) ? readdirSync(folder).filter(file => file.endsWith('.md')).map(name) : [])
const written = inside('posts')
const built = files.filter(file => file.startsWith('blog/') && file !== 'blog/index.html').map(file => file.split('/')[1])

test('each post has a page, and nothing else has', () => {
  expect(built).toEqual(written.toSorted())
})

test('a draft is seen only by who works on it', () => {
  expect(folders(false)).toEqual(['posts/*.md'])
  expect(folders(true)).toContain('drafts/*.md')
  expect(inside('drafts').filter(draft => built.includes(draft))).toEqual([])
  expect(readFileSync('.gitignore', 'utf8').split('\n')).toContain('drafts/')
})

test('the blog is linked when there is something to read', () => {
  const there = written.length > 0
  expect([existsSync(join(DIST, BLOG, 'index.html')), existsSync(join(DIST, FEED))]).toEqual([there, there])
  for (const file of ['index.html', 'manual/index.html', 'play/index.html']) {
    const page = read(file)
    expect(page.all('a').some(one => attribute(one, 'href') === BLOG), file).toBe(there)
    expect(page.all('link').some(one => attribute(one, 'href') === FEED), file).toBe(there)
  }
})

test.runIf(written.length > 0)('the feed has every post', () => {
  const links = [...readFileSync(join(DIST, FEED), 'utf8').matchAll(/<item>.*?<link>(.*?)<\/link>/gs)].map(([, link]) => link)
  expect(links.toSorted()).toEqual(written.map(post => `${words.address}${BLOG}${post}/`).toSorted())
})
