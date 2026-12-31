import { words } from '../site/words'

export const GET = () => new Response(`User-agent: *\nAllow: /\n\nSitemap: ${words.address}/sitemap-index.xml\n`)
