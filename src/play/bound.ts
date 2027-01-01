/** The sections of a module that stand in front of its memory, and the memory itself. */
const MEMORY = 5
const HEADER = 8
/** Of a limit: whether it names a most. */
const HAS_MOST = 1

/** The module, with a memory that never has more than `most` pages of 64 KB. A program that asks for more is told that there is none. */
export function bounded(module: Uint8Array, most: number): Uint8Array<ArrayBuffer> {
  let at = HEADER
  while (at < module.length) {
    const start = at
    const id = module[at]
    const size = number(module, at + 1)
    const end = size.next + size.value
    if (id === MEMORY) {
      const count = number(module, size.next)
      const flags = module[count.next]
      const least = number(module, count.next + 1)
      if (count.value !== 1 || (flags !== 0 && flags !== HAS_MOST)) throw new Error('the module has another kind of memory')
      if (least.value > most) throw new Error(`the module begins with ${least.value} pages, and may have ${most}`)
      const limits = [1, HAS_MOST, ...written(least.value), ...written(most)]
      return joined([module.subarray(0, start), Uint8Array.of(MEMORY, ...written(limits.length), ...limits), module.subarray(end)])
    }
    at = end
  }
  throw new Error('the module has no memory')
}

/** A number in LEB128, and where the next one begins. */
function number(bytes: Uint8Array, at: number): { value: number; next: number } {
  let [value, scale] = [0, 1]
  for (let next = at; next < bytes.length; next++) {
    const byte = bytes[next] ?? 0
    value += (byte & 0x7f) * scale
    if (byte < 0x80) return { value, next: next + 1 }
    scale *= 0x80
  }
  throw new Error('the module ends within a number')
}

function written(value: number): number[] {
  return value < 0x80 ? [value] : [(value % 0x80) | 0x80, ...written(Math.floor(value / 0x80))]
}

function joined(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  let at = 0
  for (const part of parts) {
    out.set(part, at)
    at += part.length
  }
  return out
}
