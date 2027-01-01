import rss from '@astrojs/rss'
import type { APIRoute, GetStaticPaths } from 'astro'
import { link, posts } from '../../site/blog'
import { words } from '../../site/words'

export const getStaticPaths = (async () => ((await posts()).length > 0 ? [{ params: { feed: 'feed' } }] : [])) satisfies GetStaticPaths

export const GET: APIRoute = async () => rss({
  title: words.name,
  description: words.page.blog.about ?? words.about,
  site: words.address,
  customData: '<language>en</language>',
  items: (await posts()).map(post => ({ title: post.data.title, description: post.data.about, pubDate: post.data.date, link: link(post) })),
})
