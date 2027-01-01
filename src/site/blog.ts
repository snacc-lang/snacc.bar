import { getCollection, type CollectionEntry } from 'astro:content'
import { address, type Page } from './head'
import { BLOG } from './links'

export type Post = CollectionEntry<'blog'>

/** All posts, the newest first. */
export const posts = async (): Promise<Post[]> => (await getCollection('blog')).toSorted((a, b) => b.data.date.getTime() - a.data.date.getTime())

export const page = ({ id, data }: Post): Page => ({ path: `${BLOG}${id}/`, title: data.title, about: data.about, date: data.date })
export const link = (post: Post) => address(page(post))

const DAY = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' })
export const day = (date: Date) => ({ text: DAY.format(date), datetime: date.toISOString().slice(0, 10) })
