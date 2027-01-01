import { readFile } from 'node:fs/promises'
import satori from 'satori'
import sharp from 'sharp'
import { field, ink } from './palette'
import { words } from './words'

const [WIDTH, HEIGHT] = [1280, 640]
const face = (name: string) => readFile(`brand/fonts/${name}`)
const fonts = Promise.all(['TeXGyreSchola-Bold.otf', 'LibreFranklin-Regular.ttf'].map(face))
// The head at the right edge, from top to bottom, as `edge` in brand/brand.typ has it.
const head = readFile('brand/cut/prints/square-ink.svg', 'utf8').then(async svg => {
  const size = Math.round(HEIGHT * 1.07)
  const print = await sharp(Buffer.from(svg.replace('<svg ', `<svg fill="${ink.hex}" `))).resize(size, size).png().toBuffer()
  const cut = await sharp(print).extract({ left: 0, top: 0, width: size, height: HEIGHT }).toBuffer()
  return sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: field.hex } }).composite([{ input: cut, left: WIDTH - size, top: 0 }]).png().toBuffer()
})

/** The picture that a link to a page is shown with: `card` in brand/pieces.typ, with a title and what is said below it. */
export async function card(title: string, note: string): Promise<Buffer> {
  const [schola, franklin] = await fonts
  if (!schola || !franklin) throw new Error('a font of the cards is missing')
  const box = (style: Record<string, string | number>, children: string) => ({ type: 'div', key: null, props: { style: { position: 'absolute', ...style }, children } })
  const svg = await satori({
    type: 'div',
    key: null,
    props: {
      style: { display: 'flex', width: '100%', height: '100%', fontFamily: 'Franklin', color: ink.hex },
      children: [
        box({ left: 88, top: 72, fontFamily: 'Schola', fontSize: 64, letterSpacing: '-0.025em', lineHeight: 1 }, words.name),
        box({ left: 88, top: 208, width: 560, fontFamily: 'Schola', fontSize: title.length > 24 ? 52 : 72, lineHeight: 1.1, letterSpacing: '-0.02em' }, title),
        box({ left: 88, bottom: 72, width: 520, fontSize: 28, lineHeight: 1.4, display: 'block', lineClamp: 4 }, note.split(/(?<=\.) (?=[A-Z])/)[0] ?? ''),
      ],
    },
  }, {
    width: WIDTH, height: HEIGHT,
    fonts: [{ name: 'Schola', data: schola, weight: 700, style: 'normal' }, { name: 'Franklin', data: franklin, weight: 400, style: 'normal' }],
  })
  return sharp(await head).composite([{ input: Buffer.from(svg) }]).png({ palette: true, colours: 8, dither: 0, effort: 10 }).toBuffer()
}
