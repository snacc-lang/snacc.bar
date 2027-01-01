/** What stands in front of a program in the fragment of an address. */
const NAME = 'code='
/** More than this is no program that somebody wrote. A short link could otherwise fill the memory. */
export const LONGEST = 200_000

/** The fragment that holds a program. */
export async function packed(text: string): Promise<string> {
  const bytes = await read(new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw')))
  return `#${NAME}${btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join('')).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')}`
}

/** The program in a fragment, if it says that it has one. One that is cut off or is none is an error. */
export async function unpacked(fragment: string): Promise<string | undefined> {
  if (!fragment.startsWith(`#${NAME}`)) return undefined
  const coded = fragment.slice(NAME.length + 1).replaceAll('-', '+').replaceAll('_', '/')
  const bytes = Uint8Array.from(atob(coded), letter => letter.charCodeAt(0))
  return new TextDecoder('utf-8', { fatal: true }).decode(await read(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))))
}

async function read(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const parts: number[] = []
  for (const reader = stream.getReader(); ; ) {
    const { done, value } = await reader.read()
    if (done) return Uint8Array.from(parts)
    if (parts.length + value.length > LONGEST) throw new Error('this is more than a program')
    for (const byte of value) parts.push(byte)
  }
}
