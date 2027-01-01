/** The compiler, and on the way how much of it is there, from 0 to 1. */
export async function load({ address, size }: { address: string; size: number }, arrived: (part: number) => void): Promise<WebAssembly.Module> {
  const response = await fetch(address)
  if (!response.ok || !response.body) throw new Error(`the server says ${response.status}`)
  let bytes = 0
  const counted = response.body.pipeThrough(new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
    transform(piece, out) {
      bytes += piece.length
      arrived(bytes / size)
      out.enqueue(piece)
    },
  }))
  return WebAssembly.compileStreaming(new Response(counted, { headers: { 'Content-Type': 'application/wasm' } }))
}
