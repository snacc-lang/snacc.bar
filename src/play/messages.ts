import type { End } from './process'
import type { Refusal } from './refusals'

/** What the page asks of the worker. The first message brings the compiler, and the memory through which a program is given what somebody types. */
export type Asked =
  | { kind: 'begin'; compiler: WebAssembly.Module; line: SharedArrayBuffer | undefined }
  | { kind: 'run'; text: string; columns: number }
  | { kind: 'format'; text: string; columns: number }

/** What the worker tells. `took` is in milliseconds, and `said` is what the compiler prints, with its colours. */
export type Told =
  | { kind: 'refused'; said: string; refusals: Refusal[] }
  | { kind: 'formatted'; text: string }
  | { kind: 'built'; took: number }
  | { kind: 'printed'; text: string }
  | { kind: 'reads'; forever: boolean }
  | { kind: 'full' }
  | { kind: 'ended'; end: End; took: number }
  | { kind: 'failed'; what: string }
