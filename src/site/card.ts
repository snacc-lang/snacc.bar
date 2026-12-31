import { readFile } from 'node:fs/promises'
import satori from 'satori'
import sharp from 'sharp'
import { accent, ink, paper } from './palette'
import { words } from './words'

const [WIDTH, HEIGHT] = [1280, 640]
const face = (name: string) => readFile(`src/assets/fonts/texgyreschola-${name}.otf`)
const fonts = Promise.all([face('regular'), face('bold')])
// The head at the right edge, from top to bottom, as `edge` in brand/brand.typ has it.
const head = readFile('brand/cut/prints/square-ink.svg', 'utf8').then(async svg => {
  const size = Math.round(HEIGHT * 1.07)
  const print = await sharp(Buffer.from(svg.replace('#000000', ink.hex))).resize(size, size).png().toBuffer()
  const cut = await sharp(print).extract({ left: 0, top: 0, width: size, height: HEIGHT }).toBuffer()
  return sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: paper.hex } }).composite([{ input: cut, left: WIDTH - size, top: 0 }]).png().toBuffer()
})

/** The picture that a link to a page is shown with: `card` in brand/pieces.typ, with a title and what is said below it. */
export async function card(title: string, note: string): Promise<Buffer> {
  const [regular, bold] = await fonts
  const box = (style: Record<string, string | number>, children: string) => ({ type: 'div', key: null, props: { style: { position: 'absolute', ...style }, children } })
  const svg = await satori({
    type: 'div',
    key: null,
    props: {
      style: { display: 'flex', width: '100%', height: '100%', fontFamily: 'Schola', color: ink.hex },
      children: [
        box({ left: 88, top: 92, fontSize: 88, fontWeight: 700, letterSpacing: '-0.025em', lineHeight: 1 }, words.name),
        box({ left: 92, top: 240, width: 540, fontSize: title.length > 24 ? 48 : 60, fontWeight: 700, lineHeight: 1.2, letterSpacing: '-0.01em' }, title),
        box({ left: 92, bottom: 72, width: 520, fontSize: 28, lineHeight: 1.35, color: accent.hex, display: 'block', lineClamp: 4 }, note.split(/(?<=\.) (?=[A-Z])/)[0] ?? ''),
      ],
    },
  }, {
    width: WIDTH, height: HEIGHT,
    fonts: [{ name: 'Schola', data: regular, weight: 400, style: 'normal' }, { name: 'Schola', data: bold, weight: 700, style: 'normal' }],
  })
  return sharp(await head).composite([{ input: Buffer.from(svg) }]).png({ palette: true, colours: 8, dither: 0, effort: 10 }).toBuffer()
}
