import type { Part } from '../site/parts'
import { printed } from '../site/terminal'
import { placed, type Point, type Refusal } from './refusals'

/** What stands for itself in a message, and where it leads. */
export type Turns = (text: string) => Node | undefined

/** What a program or the compiler prints. A program may print faster than a page is drawn, so all that comes between two pictures is added at once. */
export class Paper {
  private waiting = ''
  private asked = 0
  private isOld = false

  constructor(private readonly element: HTMLElement) {}

  clear() {
    cancelAnimationFrame(this.asked)
    this.asked = 0
    this.waiting = ''
    this.isOld = false
    this.element.replaceChildren()
  }

  /** What is there stays until something new comes, so that nothing flashes while somebody writes. */
  renew() {
    this.settle()
    this.isOld = true
  }

  /** What is there stays after all. */
  keep() {
    this.isOld = false
  }

  /** All has been printed. */
  end() {
    this.settle()
    if (this.isOld) this.clear()
  }

  print(text: string) {
    this.waiting += text
    this.asked ||= requestAnimationFrame(() => this.settle())
  }

  /** What has been printed stands on the page now. */
  settle() {
    cancelAnimationFrame(this.asked)
    this.asked = 0
    const printing = this.waiting
    this.waiting = ''
    if (printing) this.add(nodes(printed(printing)))
  }

  /** A line that the page says itself, or that somebody typed. */
  note(text: string, kind: 'typed' | 'said') {
    this.settle()
    const line = document.createElement('i')
    line.className = `code-${kind}`
    line.textContent = `${text}\n`
    const isWithin = kind === 'said' && this.text !== '' && !this.text.endsWith('\n')
    this.add(isWithin ? ['\n', line] : [line])
  }

  /** What the compiler says. The places in the program lead there, and the code of each refusal to its page. */
  refuse(said: string, refusals: Refusal[], go: (point: Point) => void) {
    this.add(nodes(printed(said), text => {
      const found = refusals.find(refusal => text === refusal.code || text === placed(refusal))
      if (!found) return undefined
      const link = document.createElement('a')
      link.textContent = text
      link.href = text === found.code ? `/manual/errors/#${found.code}` : '#editor'
      if (text !== found.code) link.addEventListener('click', event => {
        event.preventDefault()
        go(found.at.from)
      })
      return link
    }))
  }

  get text(): string {
    return this.element.textContent ?? ''
  }

  private add(parts: (Node | string)[]) {
    if (this.isOld) this.clear()
    const isAtEnd = this.element.scrollTop + this.element.clientHeight >= this.element.scrollHeight - 4
    this.element.append(...parts)
    if (isAtEnd) this.element.scrollTop = this.element.scrollHeight
  }
}

function nodes(lines: Part[][], turn: Turns = () => undefined): (Node | string)[] {
  return lines.flatMap((line, i) => [
    ...(i > 0 ? ['\n'] : []),
    ...line.map(({ text, kind }) => {
      const content = turn(text) ?? text
      if (!kind) return content
      const piece = document.createElement('i')
      piece.className = kind.split(' ').map(one => (one === 'under' ? one : `code-${one}`)).join(' ')
      piece.append(content)
      return piece
    }),
  ])
}
