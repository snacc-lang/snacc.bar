// Slides in the look of the brand: `#show: slides.with(title: [..])`, then a heading for every slide.
#import "../brand.typ": *

#let slides(title: none, note: none, body) = {
  set document(title: title)
  set page(width: 254mm, height: 142.9mm, margin: (x: 18mm, top: 16mm, bottom: 18mm), fill: paper,
    footer: context text(font: sans, size: 9pt, fill: ink, [#wordmark(10pt) #h(1fr) #counter(page).display()]))
  show: written.with(18pt)
  show raw.where(block: true): set text(size: 0.9em)
  show heading.where(level: 1): it => { pagebreak(weak: true); block(below: 1em, text(size: 28pt, it.body)) }
  page(margin: 0pt, fill: field, footer: none)[
    #edge(dx: 26mm)
    #place(left + horizon, dx: 18mm, block(width: 112mm)[
      #par(leading: 0.45em, text(font: serif, size: 36pt, weight: "bold", tracking: -0.02em, title))
      #text(size: 14pt, note)
    ])
    #place(left + bottom, dx: 18mm, dy: -14mm, wordmark(18pt))
  ]
  body
}

// A slide of a single thought, on the dark ground.
#let pause(body) = page(fill: ink, footer: none, align(horizon, text(font: serif, size: 34pt, weight: "bold", fill: field, tracking: -0.02em, {
  show raw: set text(fill: glow)
  body
})))
