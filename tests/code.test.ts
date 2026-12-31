import { expect, test } from 'vitest'
import { coloured } from '../src/site/code'

const kinds = (text: string, lang?: 'sh') => coloured(text, lang).map(line => line.flatMap(({ text: part, kind }) => (kind ? [`${kind} ${part.trim()}`] : [])))

test('a program has the colours of its words, types and texts', () => {
  expect(kinds('@json.Ignored\nNode := (at: Kind) // here\nif self.x == 12 { "a{b}c" }')).toEqual([
    ['word @json.Ignored'],
    ['type Node', 'type Kind', 'note // here'],
    ['word if', 'word self', 'text 12', 'text "a', 'text c"'],
  ])
})

test('a session has those of its commands and options', () => {
  expect(kinds('snacc build compiler --out one\n./one build', 'sh')).toEqual([['word snacc', 'type --out'], ['word ./one']])
})

test('a plain name has none', () => {
  expect(kinds('area')).toEqual([[]])
})
