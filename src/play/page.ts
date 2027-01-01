import { compiler, examples } from 'snacc:playground'
import { Editor } from './editor'
import { keep, kept } from './kept'
import { LIMITS } from './limits'
import { packed, unpacked } from './link'
import { load } from './load'
import { type Heard, Machine } from './machine'
import { Paper } from './paper'

/** What is going on. */
type State = 'empty' | 'loading' | 'ready' | 'busy' | 'reading'

/** Letters of the output that somebody hears who does not see it. */
const HEARD = 500

function find<T extends Element>(name: string, kind: new () => T): T {
  const found = document.querySelector(name)
  if (!(found instanceof kind)) throw new Error(`the playground has no ${name}`)
  return found
}
const button = (name: string) => find(name, HTMLButtonElement)
const [page, place, choice, note, state, heard] = [find('.play', HTMLElement), find('#editor', HTMLElement), find('#choice', HTMLSelectElement), find('#note', HTMLElement), find('#state', HTMLElement), find('#heard', HTMLElement)]
const [run, format, share] = [button('#run'), button('#format'), button('#share')]
const [output, typing, line, bar] = [find('#output', HTMLElement), find('#typing', HTMLFormElement), find('#line', HTMLInputElement), find('progress', HTMLProgressElement)]
const paper = new Paper(output)

const text = (what: string) => (why: unknown) => `${what}: ${why instanceof Error ? why.message : String(why)}`
const time = (took: number) => (took < 1000 ? `${Math.max(Math.round(took), 1)} ms` : `${Math.round(took / 100) / 10} s`)

// The program: what somebody wrote, one of the examples, or what a link brought.
const [MINE, LINKED] = ['mine', 'linked']
let mine = kept()
let linked: string | undefined
let isShown = false

const editor = new Editor(place, '', {
  'aria-label': 'Program', 'aria-describedby': 'keys', spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off', translate: 'no',
}, () => {
  // What the page shows by itself is nobody's work yet.
  if (isShown) return
  note.textContent = ''
  mine = editor.text
  choose(MINE)
  if (location.hash) history.replaceState(null, '', location.pathname)
  if (!keep(mine)) note.textContent = 'This browser does not keep your program.'
})

function choose(value: string) {
  for (const own of choice.querySelectorAll<HTMLOptionElement>('option[data-own]')) own.hidden = own.value === MINE ? mine === undefined : linked === undefined
  choice.value = value
}

function show(program: string, value: string) {
  isShown = true
  editor.text = program
  isShown = false
  choose(value)
}

async function open() {
  try {
    linked = await unpacked(location.hash)
  } catch {
    note.textContent = 'This link has no program that can be read. It may be cut off.'
  }
  if (linked !== undefined) show(linked, LINKED)
  else if (mine !== undefined) show(mine, MINE)
  else show(examples[0]?.text ?? '', '0')
}

choice.addEventListener('change', () => {
  note.textContent = ''
  const program = choice.value === MINE ? mine : choice.value === LINKED ? linked : examples[Number(choice.value)]?.text
  if (program === undefined) return
  if (location.hash && choice.value !== LINKED) history.replaceState(null, '', location.pathname)
  show(program, choice.value)
})
addEventListener('hashchange', open)

// The output, and what is said of it.
let now: State = 'empty'
let took = 0
/** What is waited for until the compiler is there. */
let wanted: 'run' | 'format' | undefined
let machine: Machine | undefined

function turn(next: State, said = '') {
  now = next
  page.dataset['state'] = next
  const isBusy = next === 'busy' || next === 'reading'
  run.ariaLabel = isBusy ? 'Stop' : 'Run'
  run.title = isBusy ? 'Stop' : 'Run, Ctrl+Enter'
  typing.hidden = next !== 'reading'
  state.textContent = said
}

/** The end of a run, for the eye and for the ear. */
function end(said: string) {
  paper.settle()
  turn('ready', said)
  // On a phone it stands below the program.
  output.scrollIntoView({ block: 'nearest' })
  const all = paper.text.trim()
  heard.textContent = `${said}. ${all.length > HEARD ? `${all.slice(0, HEARD)} ..` : all}`
}

function hear(told: Heard) {
  switch (told.kind) {
    case 'printed':
      paper.print(told.text)
      break
    case 'built':
      took = told.took
      turn('busy', 'Running')
      break
    case 'reads':
      paper.settle()
      turn('reading', 'Waiting for input')
      line.focus()
      break
    case 'refused':
      paper.refuse(told.said, told.refusals, point => editor.go(point))
      editor.mark(told.refusals.filter(({ at }) => at.file === 'main.sn').map(({ at }) => at))
      end(told.refusals.length === 1 ? '1 error' : told.refusals.length > 1 ? `${told.refusals.length} errors` : 'Failed')
      break
    case 'formatted': {
      const isSame = told.text === asked
      // Somebody may have gone on typing meanwhile.
      if (!isSame && editor.text === asked) editor.text = told.text
      turn('ready')
      note.textContent = isSame ? 'Nothing to format' : 'Formatted'
      break
    }
    case 'ended':
      if (told.end.kind === 'broke') paper.note(told.end.why === 'stack' ? 'The program has used up its stack.' : `The program broke: ${told.end.what}`, 'said')
      end(told.end.kind === 'broke' || told.end.code !== 0 ? `Failed after ${time(told.took)}${told.end.kind === 'ended' ? `, code ${told.end.code}` : ''}` : `Compiled in ${time(took)}, ran in ${time(told.took)}`)
      break
    case 'full':
      end(`Stopped after ${LIMITS.output / 1024} KB of output`)
      break
    case 'late':
      end(`Stopped after ${time(LIMITS.time)}`)
      break
    case 'failed':
      paper.note(told.what, 'said')
      end('Failed')
      break
  }
}

let asked = ''
function begin(what: 'run' | 'format') {
  note.textContent = ''
  if (!machine) {
    wanted = what
    if (now !== 'loading') void fetched()
    return
  }
  if (now === 'busy' || now === 'reading') machine.stop()
  paper.clear()
  heard.textContent = ''
  editor.mark([])
  asked = editor.text
  turn('busy', what === 'run' ? 'Compiling' : 'Formatting')
  machine[what](asked, columns())
}

/** How many letters fit in a line of the output. */
function columns(): number {
  const pen = document.createElement('canvas').getContext('2d')
  if (!pen) throw new Error('there is nothing to measure with')
  const { font, paddingLeft, paddingRight } = getComputedStyle(output)
  pen.font = font
  return Math.max(Math.floor((output.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)) / pen.measureText('0').width), 20)
}

async function fetched() {
  paper.clear()
  if (!compiler) {
    turn('empty', 'No compiler')
    paper.note('This copy of the site was built without the compiler. `pnpm playground` makes it.', 'said')
    return
  }
  turn('loading', 'Loading the compiler')
  bar.value = 0
  try {
    machine = new Machine(await load(compiler, part => { bar.value = part }), hear)
    turn('ready')
    if (wanted) begin(wanted)
  } catch (why) {
    turn('empty', 'No compiler')
    paper.note(text('The compiler did not load')(why), 'said')
  }
  wanted = undefined
}

run.addEventListener('click', () => {
  if (now !== 'busy' && now !== 'reading') return begin('run')
  machine?.stop()
  end('Stopped')
})
format.addEventListener('click', () => begin('format'))
addEventListener('keydown', event => {
  if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return
  event.preventDefault()
  event.stopPropagation()
  begin('run')
}, { capture: true })

share.addEventListener('click', async () => {
  const address = await packed(editor.text)
  history.replaceState(null, '', address)
  try {
    await navigator.clipboard.writeText(location.href)
    note.textContent = 'Link copied'
  } catch {
    note.textContent = 'The link is in the address bar'
  }
})

typing.addEventListener('submit', event => {
  event.preventDefault()
  paper.note(line.value, 'typed')
  give(line.value)
})
button('#over').addEventListener('click', () => give(undefined))
function give(said: string | undefined) {
  line.value = ''
  turn('busy', 'Running')
  machine?.give(said)
}

void open()
void fetched()
