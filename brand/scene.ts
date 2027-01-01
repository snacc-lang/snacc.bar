// The layers of the front page in the colours of the brand, from plates that only say how light each point is.
import { mkdir, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { field, ink, parts } from '../src/site/palette.ts'

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url))
const [from, to] = [at('cut/scene'), at('../made/scene')]
const [dark, light] = [parts(ink.hex), parts(field.hex)]

await mkdir(to, { recursive: true })
await Promise.all((await readdir(from)).map(async name => {
  const { data, info } = await sharp(`${from}/${name}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  for (let i = 0; i < data.length; i += 4) {
    const share = (data[i] ?? 0) / 255
    for (const [c, value] of dark.entries()) data[i + c] = value + ((light[c] ?? 0) - value) * share
  }
  await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).webp({ quality: 60, effort: 6, smartSubsample: true }).toFile(`${to}/${name}`)
}))
