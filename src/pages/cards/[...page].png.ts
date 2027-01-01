import type { APIRoute, GetStaticPaths } from 'astro'
import { getCollection } from 'astro:content'
import { card } from '../../site/card'
import { posts } from '../../site/blog'
import { words } from '../../site/words'

/** One for each page but the front, which has the card of the brand. */
export const getStaticPaths = (async () => [
  ...(['pictures', 'play', 'blog'] as const).map(page => ({ params: { page }, props: words.page[page] })),
  ...(await posts()).map(({ id, data }) => ({ params: { page: `blog/${id}` }, props: { title: data.title, about: data.about } })),
  ...(await getCollection('docs')).map(({ id, data }) => ({ params: { page: id }, props: { title: data.full, about: data.description } })),
]) satisfies GetStaticPaths

export const GET: APIRoute<{ title: string; about?: string }> = async ({ props }) => new Response(new Uint8Array(await card(props.title, props.about ?? '')), { headers: { 'Content-Type': 'image/png' } })
