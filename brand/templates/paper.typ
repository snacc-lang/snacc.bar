// A page to write on: `#show: paper-page.with(title: [..], date: [..])`.
#import "../brand.typ": *

// White, so that it prints without a ground.
#let paper-page(title: none, date: none, body) = {
  set document(title: title)
  set page(paper: "a4", margin: (x: 32mm, top: 28mm, bottom: 30mm),
    footer: context text(size: 9pt, fill: accent, [#title #h(1fr) #counter(page).display()]))
  set text(font: serif, size: 10.5pt, fill: ink, lang: "en")
  set par(leading: 0.72em, spacing: 1.1em, justify: true)
  set list(marker: text(fill: accent)[•])
  show raw: set text(font: mono, size: 1.2em)
  show link: set text(fill: accent)
  show heading: set text(tracking: -0.01em)
  show heading: set block(above: 1.6em, below: 0.8em)
  grid(columns: (1fr, auto), align: (left + bottom, right + bottom),
    { text(size: 24pt, weight: "bold", tracking: -0.02em, title); linebreak(); text(size: 9.5pt, fill: accent, date) },
    standing(26pt, name: "single"))
  line(length: 100%, stroke: 0.5pt + ink)
  v(4mm)
  body
}
