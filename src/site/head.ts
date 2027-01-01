import card from '../../made/social/card.png'
import { words } from './words'

/** What a page says of itself. A `lost` one stands for addresses that lead nowhere, and is not to be found. */
export type Page = { path: string; title: string; about?: string | undefined; lost?: boolean; date?: Date }

export const titled = ({ title }: Page) => (title.includes(words.name) ? title : `${title}, ${words.name}`)
export const about = (page: Page) => page.about ?? words.about
export const address = ({ path }: Page) => new URL(path, words.address).href

/** The picture that a link to the page is shown with: its own, and for the front that of the brand. */
export const preview = ({ path }: Page) => ({
  href: new URL(path === '/' ? card.src : `/cards${path.slice(0, -1)}.png`, words.address).href,
  width: card.width,
  height: card.height,
  alt: path === '/' ? words.card.alt : words.card.alt.replace('The word snacc', 'The title of the page'),
})

/** The page in the terms of schema.org. A search takes the name of a site from its `WebSite`. */
export function facts(page: Page) {
  const home = `${words.address}/`
  const site = { '@type': 'WebSite', '@id': `${home}#site`, name: words.name, url: home }
  if (page.date) {
    return { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: page.title, description: about(page), url: address(page), datePublished: page.date.toISOString(), image: preview(page).href, inLanguage: 'en', isPartOf: site }
  }
  if (page.path !== '/') {
    return { '@context': 'https://schema.org', '@type': 'WebPage', name: page.title, description: about(page), url: address(page), inLanguage: 'en', isPartOf: site }
  }
  const language = { '@type': 'ComputerLanguage', '@id': `${home}#language`, name: words.name, description: words.line, url: home, sameAs: words.source }
  const code = {
    '@type': 'SoftwareSourceCode', name: words.name, description: words.about, url: home, codeRepository: words.source, license: words.license,
    image: preview(page).href, programmingLanguage: { '@id': language['@id'] },
  }
  return { '@context': 'https://schema.org', '@graph': [{ ...site, description: words.about, inLanguage: 'en' }, language, code] }
}
