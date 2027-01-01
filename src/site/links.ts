import { words } from './words'

export const BLOG = '/blog/'
export const FEED = `${BLOG}feed.xml`

/** `first` is what somebody new is to do. */
export const nav: { label: string; to: string; first?: true }[] = [
  { label: 'Documentation', to: '/manual/' },
  { label: 'Playground', to: '/play/' },
  { label: 'Blog', to: BLOG },
  { label: 'Source', to: words.source },
  { label: 'Get started', to: '/#start', first: true },
]

export const footer = [
  { title: 'Learn', links: [{ label: 'Introduction', to: '/#introduction' }, { label: 'Getting started', to: '/manual/start/' }, { label: 'Tour', to: '/manual/tour/' }, { label: 'Cookbook', to: '/manual/guide/' }] },
  { title: 'Look up', links: [{ label: 'Language', to: '/manual/language/' }, { label: 'Library', to: '/manual/library/' }, { label: 'Commands', to: '/manual/tools/commands/' }, { label: 'Errors', to: '/manual/errors/' }] },
  { title: 'Take part', links: [{ label: 'Playground', to: '/play/' }, { label: 'Source', to: words.source }, { label: 'Discussions', to: `${words.source}/discussions` }, { label: 'Report a bug', to: `${words.source}/issues` }, { label: 'Brand', to: '/pictures/' }] },
]
