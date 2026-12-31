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
for (const path of ['made/midnight/logo.png', 'made/midnight/logo-dark.png', 'made/social/card.png']) {
  await writeFile(at(path), await sharp(await readFile(at(path))).png(few).toBuffer())
}
