// The icons of the website from the avatars that `draw` made, and the pictures that are kept in the repository in few colours.
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const at = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url))
// Enough for two colours and the edges between them.
const few = { palette: true, colours: 16, dither: 0, effort: 10 }

for (const [name, piece, size] of [['touch', 'avatar', 180], ['icon-192', 'avatar', 192], ['icon-512', 'avatar', 512], ['maskable-512', 'maskable', 512]] as const) {
  await sharp(at(`made/social/${piece}.png`)).resize(size).flatten().png(few).toFile(at(`public/${name}.png`))
}
for (const path of ['made/colour/logo.png', 'made/colour/logo-dark.png', 'made/social/card.png']) {
  await writeFile(at(path), await sharp(await readFile(at(path))).png(few).toBuffer())
}

// The letter, which changes with the colours of the browser.
const letter = async (kind: string) => {
  const svg = await readFile(at(`made/colour/letter${kind}.svg`), 'utf8')
  const inside = svg.indexOf('>', svg.indexOf('<svg')) + 1
  return { start: svg.slice(0, inside), body: svg.slice(inside, svg.lastIndexOf('</svg>')) }
}
const [day, night] = await Promise.all(['', '-dark'].map(letter))
if (!day || !night) throw new Error('there is no letter')
await writeFile(at('public/favicon.svg'), `${day.start}<style>.night{display:none}@media(prefers-color-scheme:dark){.day{display:none}.night{display:inline}}</style><g class="day">${day.body}</g><g class="night">${night.body}</g></svg>\n`)

// One picture in the frame of an .ico: where its bytes begin, and how many there are.
const small = await sharp(at('made/colour/letter.svg'), { density: 288 }).resize(32).png().toBuffer()
const frame = Buffer.alloc(22)
frame.writeUInt16LE(1, 2)
frame.writeUInt16LE(1, 4)
frame.set([32, 32], 6)
frame.writeUInt16LE(1, 10)
frame.writeUInt16LE(32, 12)
frame.writeUInt32LE(small.length, 14)
frame.writeUInt32LE(frame.length, 18)
await writeFile(at('public/favicon.ico'), Buffer.concat([frame, small]))
