import type { APIRoute, GetStaticPaths } from 'astro'
import { getCollection } from 'astro:content'
import { card } from '../../site/card'
import { words } from '../../site/words'

/** One for each page but the front, which has the card of the brand. */
export const getStaticPaths = (async () => [
  { params: { page: 'pictures' }, props: { title: words.page.pictures.title, about: words.page.pictures.about } },
  ...(await getCollection('docs')).map(({ id, data }) => ({ params: { page: id }, props: { title: data.full, about: data.description } })),
]) satisfies GetStaticPaths

export const GET: APIRoute<{ title: string; about?: string }> = async ({ props }) => new Response(new Uint8Array(await card(props.title, props.about ?? '')), { headers: { 'Content-Type': 'image/png' } })
