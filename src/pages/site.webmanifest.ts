import { field, ink } from '../site/palette'
import { words } from '../site/words'

const icon = (src: string, size: number, purpose: string) => ({ src: `/${src}`, sizes: `${size}x${size}`, type: 'image/png', purpose })

export const GET = () => new Response(JSON.stringify({
  id: '/', name: words.name, short_name: words.name, description: words.about, lang: 'en', start_url: '/', display: 'browser', background_color: field.hex, theme_color: ink.hex,
  icons: [icon('icon-192.png', 192, 'any'), icon('icon-512.png', 512, 'any'), icon('maskable-512.png', 512, 'maskable')],
}))
