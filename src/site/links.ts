import { words } from './words'

export const nav = [
  { label: 'Introduction', to: '/#introduction' },
  { label: 'Getting started', to: '/#start' },
  { label: 'Playground', to: '/play/' },
  { label: 'Documentation', to: '/manual/' },
  { label: 'Source', to: words.source },
]

export const footer = [
  { title: 'Learn', links: [{ label: 'Getting started', to: '/manual/start/' }, { label: 'Tour', to: '/manual/tour/' }, { label: 'Cookbook', to: '/manual/guide/' }] },
  { title: 'Look up', links: [{ label: 'Language', to: '/manual/language/' }, { label: 'Library', to: '/manual/library/' }, { label: 'Commands', to: '/manual/tools/commands/' }] },
  { title: 'Take part', links: [{ label: 'Source', to: words.source }, { label: 'Report a bug', to: `${words.source}/issues` }, { label: 'Brand', to: '/pictures/' }] },
]
