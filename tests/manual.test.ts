import { expect, test } from 'vitest'
import { short } from '../src/manual/loader'
import { Manual } from '../src/manual/manual'
import { NARROW } from '../src/manual/plugin'
import { files, Page, read, text } from './page'

const manual = await Manual.read()

test('every guide and every module has its page', () => {
  const built = new Set(files.map(file => file.replace(/\/index\.html$/, '')))
  const wanted = [...[...manual.guides.values()].map(manual.place), ...[...manual.modules.keys()].map(name => `manual/${name.replaceAll('.', '/')}`)]
  expect(wanted.filter(place => !built.has(place))).toEqual([])
  expect(built.has('manual/std/nothing')).toBe(false)
})

test('a module has all its names, each once', () => {
  for (const [name, module] of manual.modules) {
    const ids = read(`manual/${name.replaceAll('.', '/')}/index.html`).elements.flatMap(one => one.attrs.filter(({ name: key }) => key === 'id').map(({ value }) => value))
    const names = [...module.types, ...module.functions, ...module.values, ...[...module.methods.values()].flat()].map(entry => entry.name)
    expect(names.filter(one => ids.filter(id => id === one).length !== 1), name).toEqual([])
  }
})

test('every code of the compiler is explained, each once', () => {
  const ids = read('manual/errors/index.html').elements.flatMap(one => one.attrs.filter(({ name }) => name === 'id').map(({ value }) => value))
  expect(manual.codes.length).toBeGreaterThan(200)
  expect(manual.codes.filter(({ code }) => ids.filter(id => id === code).length !== 1)).toEqual([])
})

test('code has its colours', () => {
  const page = read('manual/tour/index.html')
  expect(page.all('div.ec-line').length).toBeGreaterThan(50)
  expect(page.html).toMatch(/class="var-[0-9a-z]+">main/)
})

test('a description ends with a sentence', () => {
  expect(short('One is `here`. Two is there:')).toBe('One is here. Two is there.')
  expect(short(`First. Second ${'word '.repeat(60)}`)).toBe('First.')
})

test('no table has a first column that takes the room of the others', () => {
  const cells = (page: Page) => page.all('tr').flatMap(row => row.childNodes.find(cell => 'tagName' in cell && cell.tagName === 'td') ?? [])
  const wide = (page: Page) => cells(page).flatMap(cell => ('tagName' in cell ? [text(cell)] : [])).filter(said => said.length > NARROW)
  const pages = files.filter(file => file.startsWith('manual/')).map(file => read(file))
  expect(pages.flatMap(wide)).toEqual([])
  expect(wide(new Page(`<table><tr><td>${'x'.repeat(NARROW + 1)}</td></tr></table>`))).toHaveLength(1)
  expect(pages.some(page => page.all('dl.entries').length > 0)).toBe(true)
})

test('a program of another language has the one in snacc beside it', () => {
  const pairs = ['rust', 'go', 'python', 'c'].flatMap(name => read(`manual/guide/coming/${name}/index.html`).all('div.versus')).map(pair => pair.childNodes.filter(one => 'tagName' in one).length)
  expect(pairs.length).toBeGreaterThan(5)
  expect(pairs.filter(count => count !== 2)).toEqual([])
})
