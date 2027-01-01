import { basename } from 'node:path'

/** Where the posts are. What is in `drafts/` is in no repository, and only who works on the site sees it. */
export const folders = (working: boolean) => (working ? ['posts/*.md', 'drafts/*.md'] : ['posts/*.md'])
export const name = (file: string) => basename(file, '.md')
