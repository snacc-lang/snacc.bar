// A page to write on: `#show: paper-page.with(title: [..], date: [..])`.
#import "../brand.typ": *

// White, so that it prints without a ground.
#let paper-page(title: none, date: none, body) = {
  set document(title: title)
  set page(paper: "a4", margin: (x: 32mm, top: 28mm, bottom: 30mm),
    footer: context text(font: sans, size: 9pt, fill: ink.transparentize(25%), [#title #h(1fr) #counter(page).display()]))
  show: written.with(10.5pt)
  show heading: set block(above: 1.6em, below: 0.8em)
  grid(columns: (1fr, auto), align: (left + bottom, right + bottom),
    { text(font: serif, size: 26pt, weight: "bold", tracking: -0.02em, title); linebreak(); text(size: 9.5pt, date) },
    standing(26pt, name: "single"))
  v(8mm)
  body
}
