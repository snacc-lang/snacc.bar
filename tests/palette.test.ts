import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { accent, code, field, glow, ink, paper } from '../src/site/palette'

const light = (hex: string) => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255).map(part => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4)).reduce((sum, part, i) => sum + part * ([0.2126, 0.7152, 0.0722][i] ?? 0), 0)
const contrast = (one: string, other: string) => {
  const [dark = 0, bright = 0] = [light(one), light(other)].toSorted((a, b) => a - b)
  return (bright + 0.05) / (dark + 0.05)
}

test('each colour can be read on what it stands on', () => {
  const pairs = [[ink, field], [ink, paper], [accent, field], [accent, paper], [field, ink], [paper, ink], [glow, ink], ...Object.values(code).map(colour => [colour, ink])]
  expect(pairs.filter(([text, ground]) => text && ground && contrast(text.hex, ground.hex) < 4.5)).toEqual([])
  expect(contrast(glow.hex, field.hex)).toBeLessThan(4.5)
  expect(contrast('#000000', '#ffffff')).toBeCloseTo(21)
})

test('the prints have taken the colours of the palette', () => {
  /** Typst puts a print into a drawing as a picture of its own. */
  const whole = (svg: string) => svg.replaceAll(/data:image\/svg\+xml;base64,([\w+/=]+)/g, (_, inner: string) => Buffer.from(inner, 'base64').toString())
  const has = (file: string, colour: string) => whole(readFileSync(`made/${file}.svg`, 'utf8')).toLowerCase().includes(colour)
  expect(['logo', 'small', 'pair', 'single', 'portrait'].filter(name => !has(`colour/${name}`, ink.hex) || !has(`colour/${name}-dark`, field.hex))).toEqual([])
  expect(has('mono/logo', ink.hex)).toBe(false)
})
