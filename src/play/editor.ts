import { defaultKeymap, history, historyKeymap, indentWithTab, isolateHistory } from '@codemirror/commands'
import { indentOnInput, indentService, indentUnit } from '@codemirror/language'
import { EditorState, RangeSetBuilder, StateEffect, StateField, type Text, type Transaction } from '@codemirror/state'
import { Decoration, type DecorationSet, EditorView, keymap, lineNumbers } from '@codemirror/view'
import { colours } from './colours'
import { change, offset } from './places'
import type { Point } from './refusals'

/** A part of the program that the compiler has something against. */
export type Mark = { from: Point; to: Point }

const INDENT = 4

/** One step more behind an open bracket, and one less before the one that closes it. */
const indents = indentService.of((context, at) => {
  const { from, text } = context.lineAt(at)
  if (from === 0) return 0
  const above = context.lineAt(from - 1, -1).text
  const opens = /[([{]\s*$/.test(above) ? INDENT : 0
  const closes = /^\s*[)\]}]/.test(text) ? INDENT : 0
  return Math.max((/^ */.exec(above)?.[0].length ?? 0) + opens - closes, 0)
})
const language = EditorState.languageData.of(() => [{ commentTokens: { line: '//' }, indentOnInput: /^\s*[)\]}]$/ }])

const painted = StateField.define<DecorationSet>({
  create: state => paint(state.doc.toString()),
  update: (old, { docChanged, newDoc }) => (docChanged ? paint(newDoc.toString()) : old),
  provide: field => EditorView.decorations.from(field),
})

function paint(text: string): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>()
  for (const { from, to, kind } of colours(text)) builder.add(from, to, Decoration.mark({ class: kind }))
  return builder.finish()
}

const marks = StateEffect.define<Mark[]>()
/** What is marked stays so until the program changes. */
const marked = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(old, { effects, docChanged, state }: Transaction) {
    for (const effect of effects) if (effect.is(marks)) return Decoration.set(effect.value.flatMap(mark => shown(state.doc, mark)), true)
    return docChanged ? Decoration.none : old
  },
  provide: field => EditorView.decorations.from(field),
})

function shown(doc: Text, mark: Mark) {
  const [from, to] = [mark.from, mark.to].map(point => offset(doc.toString(), point))
  if (from === undefined || to === undefined) return []
  const line = Decoration.line({ class: 'wrong' }).range(doc.lineAt(from).from)
  return from < to ? [line, Decoration.mark({ class: 'fault' }).range(from, to)] : [line]
}

// The editor stands in a shadow, where it can have its styles without a place for them in the policy of the page. The variables of the page reach into it.
const look = EditorView.theme({
  '&': { height: '100%', color: 'var(--text)', fontSize: 'inherit' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'var(--mono)', lineHeight: '1.5', overflow: 'auto' },
  '.cm-content': { padding: '1rem 0', caretColor: 'var(--text)' },
  '.cm-line': { padding: '0 1rem 0 0.5rem' },
  '.cm-gutters': { border: '0', background: 'var(--tint)', color: 'var(--link)' },
  '.cm-lineNumbers .cm-gutterElement': { minWidth: '3.2ch', padding: '0 0.5rem 0 0.75rem' },
  '.word': { color: 'var(--code-word)' },
  '.text': { color: 'var(--code-text)' },
  '.type': { color: 'var(--code-type)' },
  '.note': { opacity: '0.7' },
  '.wrong': { background: 'light-dark(color-mix(in srgb, var(--glow) 38%, transparent), color-mix(in srgb, var(--glow) 9%, transparent))' },
  '.fault': { textDecoration: 'underline wavy var(--link)', textDecorationSkipInk: 'none', textUnderlineOffset: '0.2em' },
})

/** The program, as somebody writes it. */
export class Editor {
  private readonly view: EditorView

  constructor(parent: HTMLElement, text: string, attributes: Record<string, string>, changed: () => void) {
    const root = parent.attachShadow({ mode: 'open' })
    this.view = new EditorView({
      root,
      parent: root,
      state: EditorState.create({
        doc: text,
        extensions: [
          lineNumbers(), history(), indentOnInput(), indentUnit.of(' '.repeat(INDENT)), EditorState.tabSize.of(INDENT), indents, language, painted, marked, look,
          EditorView.contentAttributes.of(attributes),
          EditorView.updateListener.of(({ docChanged }) => { if (docChanged) changed() }),
          keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
        ],
      }),
    })
  }

  get text(): string {
    return this.view.state.doc.toString()
  }

  /** Another text, which can be undone on its own. */
  set text(text: string) {
    if (text !== this.text) this.view.dispatch({ changes: change(this.text, text), annotations: isolateHistory.of('full'), scrollIntoView: true })
  }

  mark(all: Mark[]) {
    this.view.dispatch({ effects: marks.of(all) })
  }

  /** Puts the cursor there. */
  go(point: Point) {
    this.view.dispatch({ selection: { anchor: offset(this.text, point) }, effects: EditorView.scrollIntoView(offset(this.text, point), { y: 'center' }) })
    this.view.focus()
  }
}
