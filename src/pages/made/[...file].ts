import { readdir, readFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import type { APIRoute, GetStaticPaths } from 'astro'

/** What `brand/draw` made, as it is, for the page of the brand. */
export const getStaticPaths = (async () => {
  const files = await readdir('made', { recursive: true, withFileTypes: true })
  return files.filter(file => file.isFile()).map(file => ({ params: { file: relative('made', join(file.parentPath, file.name)) } }))
}) satisfies GetStaticPaths

export const GET: APIRoute = async ({ params }) => new Response(new Uint8Array(await readFile(join('made', params['file'] ?? ''))))
