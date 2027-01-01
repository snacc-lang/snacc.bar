import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Manual } from '../manual/manual'
import { plain } from '../manual/guides'
import { checkout } from '../site/checkout'
import { source } from '../site/program'
import { isWhole } from './whole'

export type Example = { title: string; text: string }
export type Shelf = { title: string; examples: Example[] }

const TOUR = 'docs/tour.md'

/** The programs to choose from: those of the front page, those of the tour, and one that reads what somebody types. All of them are somewhere else already. */
export async function shelves(): Promise<Shelf[]> {
  const tour = (await Manual.read()).guides.get(TOUR)
  if (!tour) throw new Error(`there is no ${TOUR}`)
  const sections: Example[] = []
  let title = ''
  for (const node of tour.tree.children) {
    if (node.type === 'heading') title = plain(node)
    // One that its tests run may want something from who starts it, such as the name of a file.
    else if (node.type === 'code' && node.lang !== 'test' && isWhole(node.value)) sections.push({ title, text: `${node.value}\n` })
  }
  if (sections.length === 0) throw new Error(`${TOUR} has no program`)
  return [
    { title: 'Introduction', examples: [{ title: 'Ten days of acorns', text: `${await source('acorns')}\n` }, { title: 'What animals eat', text: `${await source('animals')}\n` }] },
    { title: tour.title, examples: sections },
    { title: 'With input', examples: [{ title: 'Guess a number', text: await readFile(join(checkout, 'examples/small/guess.sn'), 'utf8') }] },
  ]
}
