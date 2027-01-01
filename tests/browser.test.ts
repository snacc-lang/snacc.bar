import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { type Browser, type BrowserContextOptions, chromium, type Page } from 'playwright-core'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { LIMITS } from '../src/play/limits'
import { MODULE } from '../src/play/made'
import { changed, source } from '../src/site/program'

const acorns = `${await source('acorns')}\n`
const wrong = changed(acorns, 'mut acorns', 'acorns')
const endless = 'main := (sys: System) {\n    mut n := 0\n    while n < 1000 { n = (n + 1) % 1000 }\n    sys.stdout.print("{n}")\n}\n'
const DESK = { viewport: { width: 1280, height: 800 } }
const PHONE = { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }

/** The page of the playground in a browser, with the headers that the host gives it. */
describe.runIf(existsSync(MODULE))('the playground', () => {
  let browser: Browser
  let address = ''
  // The newest day that the runtime in this version of wrangler knows is before that of the site, which runs nothing on the host.
  const host = spawn('node_modules/.bin/wrangler', ['pages', 'dev', 'dist', '--ip', '127.0.0.1', '--port', '0', '--compatibility-date', '2026-09-01'], { env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: 'true' }, stdio: ['ignore', 'pipe', 'inherit'] })

  beforeAll(async () => {
    for await (const line of createInterface({ input: host.stdout })) {
      address = /Ready on (http:\S+)/.exec(line)?.[1] ?? ''
      if (address) break
    }
    if (!address) throw new Error('the site is not served')
    host.stdout.resume()
    browser = await chromium.launch()
  })
  afterAll(async () => {
    await browser.close()
    host.kill()
    if (host.exitCode === null) await once(host, 'exit')
  })

  /** Opens the page and hands it on when the compiler is there. Whatever a browser complains about fails the test. */
  async function visit(inside: (page: Page) => Promise<void>, { path = '/play/', before = async () => {}, ...options }: BrowserContextOptions & { path?: string; before?: (page: Page) => Promise<unknown> } = {}) {
    const context = await browser.newContext({ ...DESK, permissions: ['clipboard-read', 'clipboard-write'], ...options })
    try {
      const page = await context.newPage()
      const faults: string[] = []
      page.on('console', message => { if (['error', 'warning'].includes(message.type())) faults.push(message.text()) })
      page.on('pageerror', ({ message }) => faults.push(message))
      page.on('request', request => { if (!/^(data|blob):/.test(request.url()) && new URL(request.url()).origin !== address) faults.push(`asks for ${request.url()}`) })
      await before(page)
      await page.goto(address + path)
      await is(page, 'ready')
      await inside(page)
      expect(faults).toEqual([])
    } finally {
      await context.close()
    }
  }

  const is = (page: Page, state: string) => page.waitForSelector(`.play[data-state="${state}"]`)
  const said = async (page: Page, name: string) => (await page.textContent(name)) ?? ''
  const program = (page: Page) => page.locator('.cm-content').evaluate(text => [...text.querySelectorAll('.cm-line')].map(line => line.textContent).join('\n'))

  async function write(page: Page, text: string) {
    await page.click('.cm-content')
    await page.keyboard.press('Control+A')
    await page.evaluate(one => navigator.clipboard.writeText(one), text)
    await page.keyboard.press('Control+V')
  }
  async function play(page: Page) {
    await page.keyboard.press('Control+Enter')
    await is(page, 'busy')
    await is(page, 'ready')
  }

  test('runs a program, and says so to who does not see it', () => visit(async page => {
    await page.click('#run')
    await page.waitForFunction(() => document.querySelector('#heard')?.textContent?.includes('acorns'))
    expect(await said(page, '#output')).toBe('the chipmunk has 55 acorns\n')
    expect(await said(page, '#state')).toMatch(/^Compiled in \d+ ms, ran in \d+ ms$/)
    expect(await said(page, '#heard')).toContain('the chipmunk has 55 acorns')
    expect(await page.getByRole('button', { name: 'Run' }).count()).toBe(1)
  }))

  test('runs what somebody writes, without being asked', () => visit(async page => {
    await page.waitForFunction(() => document.querySelector('#output')?.textContent?.includes('55 acorns'))
    await write(page, acorns.replace('1..11', '1..4'))
    await page.waitForFunction(() => document.querySelector('#output')?.textContent === 'the chipmunk has 6 acorns\n')
    await write(page, wrong)
    await page.waitForFunction(() => document.querySelector('#state')?.textContent === '1 error')
    expect(await page.locator('.remark').textContent()).toContain('cannot change immutable')
    expect(await said(page, '#heard')).toBe('')
  }))

  test('has a print where there is no output, and none where there is', () => visit(async page => {
    const shown = () => page.locator('.print').evaluate(print => getComputedStyle(print).opacity)
    await write(page, 'main := (sys: System) { }\n')
    await play(page)
    expect(await said(page, '#output')).toBe('')
    await expect.poll(shown).toBe('1')
    await write(page, acorns)
    await play(page)
    await expect.poll(shown).toBe('0')
  }))

  test('shows a refusal, and where it is', () => visit(async page => {
    await write(page, wrong)
    await play(page)
    expect(await said(page, '#state')).toBe('1 error')
    expect(await said(page, '#output')).toContain('cannot change immutable `acorns`')
    expect(await page.locator('.wrong').textContent()).toContain('for day in')
    expect(await page.locator('.fault').textContent()).toBe('acorns')
    expect(await page.locator('#output a').evaluateAll(all => all.map(one => one.getAttribute('href')))).toEqual(['/manual/errors/#change.name.immutable', '#editor'])
    await page.click('#output a[href="#editor"]')
    await page.keyboard.type('!')
    expect(await program(page)).toContain('{ !acorns += day }')
    expect(await page.locator('.wrong').count()).toBe(0)
  }))

  test('stops a program that does not end, and runs the next one', () => visit(async page => {
    await write(page, endless)
    await page.keyboard.press('Control+Enter')
    await page.waitForFunction(() => document.querySelector('#state')?.textContent === 'Running')
    await page.getByRole('button', { name: 'Stop' }).click()
    expect(await said(page, '#state')).toBe('Stopped')
    await write(page, acorns)
    await play(page)
    expect(await said(page, '#output')).toBe('the chipmunk has 55 acorns\n')
  }))

  test('stops a program after its time', () => visit(async page => {
    await page.clock.install()
    await write(page, endless)
    await page.keyboard.press('Control+Enter')
    await page.waitForFunction(() => document.querySelector('#state')?.textContent === 'Running')
    await page.clock.fastForward(LIMITS.time)
    expect(await said(page, '#state')).toBe('Stopped after 10 s')
  }))

  test('stops a program that prints without end', () => visit(async page => {
    await write(page, 'main := (sys: System) { while { sys.stdout.print("again") } }\n')
    await play(page)
    expect(await said(page, '#state')).toBe('Stopped after 256 KB of output')
    expect((await said(page, '#output')).length).toBeLessThanOrEqual(LIMITS.output)
  }))

  test('asks for input when a program does', () => visit(async page => {
    const typing = page.getByRole('textbox', { name: 'Input for the program' })
    expect(await typing.isVisible()).toBe(false)
    await write(page, 'use std.io\nmain := (sys: System) -> Result {\n    for line in io.lines(&sys.stdin) { sys.stdout.print("<{line?}>") }\n    sys.stdout.print("over")\n    Ok(())\n}\n')
    await page.keyboard.press('Control+Enter')
    await is(page, 'reading')
    await page.keyboard.type('é 1')
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => document.querySelector('#output')?.textContent?.includes('<é 1>'))
    await is(page, 'reading')
    await page.getByRole('button', { name: 'End of input' }).click()
    await is(page, 'ready')
    expect(await said(page, '#output')).toBe('é 1\n<é 1>\nover\n')
  }))

  test('formats a program, which can be undone', () => visit(async page => {
    await write(page, 'main:=(sys: System) {\nsys.stdout.print("x")\n}')
    await page.click('#format')
    await page.waitForFunction(() => document.querySelector('#note')?.textContent === 'Formatted')
    expect(await program(page)).toBe('main := (sys: System) {\n    sys.stdout.print("x")\n}\n')
    await page.click('.cm-content')
    await page.keyboard.press('Control+Z')
    expect(await program(page)).toContain('main:=')
  }))

  test('shares a program by its link, which keeps no one from their own', () => visit(async page => {
    await write(page, endless)
    await page.click('#share')
    await page.waitForFunction(() => document.querySelector('#note')?.textContent === 'Link copied')
    const link = await page.evaluate(() => navigator.clipboard.readText())
    expect(link).toMatch(/\/play\/#code=/)
    await write(page, acorns)
    expect(page.url()).not.toContain('#')
    await page.goto(link)
    expect(await program(page)).toBe(endless)
    await page.selectOption('#choice', 'mine')
    expect(await program(page)).toBe(acorns)
    await page.goto(`${address}/play/#code=broken`)
    await page.waitForFunction(() => document.querySelector('#note')?.textContent?.includes('cut off'))
  }))

  test('opens the program of a page', () => visit(async page => {
    await page.goto(`${address}/manual/tour/`)
    const places = await page.locator('.frame:has(.open)').first().evaluate(frame => ['.open', '.copy button'].map(name => frame.querySelector(name)?.getBoundingClientRect()).map(box => [box?.top, box?.height]))
    expect(places[0]).toEqual(places[1])
    await page.locator('a.open').nth(3).click()
    await is(page, 'ready')
    expect(await program(page)).toContain('Shape := Circle')
    expect(await page.inputValue('#choice')).toBe('linked')
  }))

  test('keeps a program until the next visit, and says when it cannot', async () => {
    await visit(async page => {
      await write(page, endless)
      await page.reload()
      expect(await program(page)).toBe(endless)
      expect(await page.inputValue('#choice')).toBe('mine')
    })
    await visit(async page => {
      await write(page, endless)
      expect(await said(page, '#note')).toBe('This browser does not keep your program.')
    }, { before: page => page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('no', 'SecurityError') } })) })
  })

  test('says why there is no compiler, and tries again', async () => {
    const context = await browser.newContext(DESK)
    const page = await context.newPage()
    await page.route('**/*.wasm', route => route.abort())
    await page.goto(`${address}/play/`)
    await page.waitForFunction(() => document.querySelector('#output')?.textContent?.startsWith('The compiler did not load'))
    await page.unroute('**/*.wasm')
    await page.click('#run')
    await page.waitForFunction(() => document.querySelector('#output')?.textContent?.includes('55 acorns'))
    await context.close()
  })

  test.each([360, 768, 1024, 1440, 2560])('no page is wider than a window of %i, and no code is broken', async width => {
    const context = await browser.newContext({ viewport: { width, height: 800 }, reducedMotion: 'reduce' })
    const page = await context.newPage()
    const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    for (const path of ['/', '/pictures/', '/manual/', '/manual/guide/coming/rust/', '/manual/std/lists/']) {
      await page.goto(address + path)
      expect(await wide(), path).toBe(0)
      expect(await page.locator('.expressive-code').evaluateAll(all => all.filter(({ clientWidth, parentElement }) => clientWidth > (parentElement?.clientWidth ?? 0)).length), path).toBe(0)
      expect(await page.locator('pre:not(.signature)').evaluateAll(all => all.filter(pre => getComputedStyle(pre.querySelector('.code') ?? pre).whiteSpace !== 'pre').length), path).toBe(0)
    }
    await page.evaluate(() => document.body.append(Object.assign(document.createElement('div'), { style: 'width: 200vw; height: 1px' })))
    expect(await wide()).toBeGreaterThan(0)
    await context.close()
  })

  test.each([1, 2])('asks a silent server once more, and then says so: silent %i times', async silent => {
    const context = await browser.newContext(DESK)
    const page = await context.newPage()
    await page.clock.install()
    let asked = 0
    await page.route('**/*.wasm', async route => { if (++asked > silent) await route.continue() })
    await page.goto(`${address}/play/`)
    for (let i = 1; i <= silent; i++) {
      await expect.poll(() => asked).toBe(i)
      await page.clock.fastForward(LIMITS.silence + 1)
    }
    if (silent > 1) {
      await page.waitForFunction(() => document.querySelector('#output')?.textContent?.includes('the server sent nothing for 10 s'))
      await page.click('#run')
    }
    await page.waitForFunction(() => document.querySelector('.play')?.getAttribute('data-state') === 'ready')
    expect(asked).toBe(silent + 1)
    await context.close()
  })

  test.each([['light', DESK], ['dark', DESK], ['light', PHONE], ['dark', PHONE]] as const)('can be read and used: %s, %j', (colorScheme, options) => visit(async page => {
    await write(page, wrong)
    await play(page)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
    const sizes = await page.locator('.play :is(.bar button, .bar select)').evaluateAll(all => all.map(one => one.getBoundingClientRect()).map(({ width, height, right }) => ({ width, height, right })))
    for (const { width, height, right } of sizes) {
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(44)
      expect(right).toBeLessThanOrEqual(options.viewport.width)
    }
    expect(await page.evaluate(faint)).toEqual([])
  }, { ...options, colorScheme }))

  test('is used with the keyboard alone', () => visit(async page => {
    const on = () => page.evaluate(() => document.activeElement?.id)
    await page.focus('#choice')
    const order: (string | undefined)[] = []
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab')
      order.push(await on())
    }
    expect(order).toEqual(['format', 'share', 'run', 'editor'])
    await page.keyboard.press('Escape')
    await page.keyboard.press('Tab')
    expect(await on()).toBe('output')
  }))
})

/** The texts of the page that have less contrast to their ground than 4.5 to 1. It runs in the browser. */
function faint(): string[] {
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const editor = document.querySelector('#editor')?.shadowRoot
  if (!pen || !editor) throw new Error('there is nothing to look at')
  /** The colours over one another, each as the browser draws it. */
  const drawn = (colours: { colour: string; opacity: number }[]) => {
    for (const { colour, opacity } of colours) {
      pen.globalAlpha = opacity
      pen.fillStyle = colour
      pen.fillRect(0, 0, 1, 1)
    }
    return Array.from(pen.getImageData(0, 0, 1, 1).data.slice(0, 3))
  }
  const light = (colour: number[]) => colour.map(value => value / 255).map(value => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)).reduce((sum, value, i) => sum + value * ([0.2126, 0.7152, 0.0722][i] ?? 0), 0)
  const above = (one: Element): Element[] => {
    const parent = one.parentElement ?? (one.getRootNode() instanceof ShadowRoot ? document.querySelector('#editor') : null)
    return parent ? [...above(parent), one] : [one]
  }
  const texts = [...document.querySelectorAll('.play *'), ...editor.querySelectorAll('*')].filter(one => one.checkVisibility() && !one.closest('.unseen') && !['OPTION', 'OPTGROUP', 'STYLE'].includes(one.tagName) && [...one.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()))
  return texts.flatMap(one => {
    const grounds = above(one).map(parent => ({ colour: getComputedStyle(parent).backgroundColor, opacity: 1 }))
    const { color } = getComputedStyle(one)
    const opacity = above(one).reduce((all, parent) => all * Number(getComputedStyle(parent).opacity), 1)
    const [front, back] = [light(drawn([...grounds, { colour: color, opacity }])), light(drawn(grounds))]
    const contrast = (Math.max(front, back) + 0.05) / (Math.min(front, back) + 0.05)
    return contrast < 4.5 ? [`${one.tagName} ${one.textContent?.slice(0, 30)}: ${contrast.toFixed(2)}`] : []
  })
}
