import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

const HOME = 'src/styles/manual'

/** What a style sheet of the manual sets on its own and not by a name of the scale: a size of type, a colour, or a space of more than half a rem. */
const loose = (css: string) => [...css.matchAll(/font-size: (?!var\(|inherit)[^;]+|#[0-9a-f]{3,8}\b|(?:margin|padding|gap)[a-z-]*: *(?:[^;(]*\s)?(?:[1-9]\d*\.?\d*|0\.[5-9]\d*)rem/g)].map(([found]) => found)

test('all sizes, spaces and colours of the manual come from its scale', () => {
  const sheets = readdirSync(HOME).filter(name => name !== 'scale.css')
  expect(sheets.length).toBeGreaterThan(4)
  expect(sheets.flatMap(name => loose(readFileSync(`${HOME}/${name}`, 'utf8')).map(found => `${name}: ${found}`))).toEqual([])
  expect(loose('a { font-size: 1.02rem; color: #711518; margin: 0 1.4rem; padding: var(--space-2) }')).toHaveLength(3)
})
