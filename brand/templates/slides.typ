// Slides in the look of the brand: `#show: slides.with(title: [..])`, then a heading for every slide.
#import "../brand.typ": *

#let slides(title: none, note: none, body) = {
  set document(title: title)
  set page(width: 254mm, height: 142.9mm, margin: (x: 18mm, top: 16mm, bottom: 18mm), fill: paper,
    footer: context text(size: 9pt, fill: accent, [#wordmark(10pt, fill: accent) #h(1fr) #counter(page).display()]))
  set text(font: serif, size: 18pt, fill: ink, lang: "en")
  set par(leading: 0.7em, spacing: 1em)
  set list(marker: text(fill: accent)[•], spacing: 0.9em)
  show raw: set text(font: mono, size: 1.2em)
  show raw.where(block: true): set text(size: 0.8em)
  show link: set text(fill: accent)
  show heading.where(level: 1): it => { pagebreak(weak: true); block(below: 1em, text(size: 27pt, tracking: -0.02em, it.body)) }
  page(margin: 0pt, fill: ink, footer: none)[
    #place(right + horizon, dx: 26mm, animal("portrait", dark: true, width: 150mm))
    #place(left + horizon, dx: 18mm, block(width: 112mm, text(fill: paper)[
      #par(leading: 0.45em, text(size: 34pt, weight: "bold", tracking: -0.02em, title))
      #text(size: 14pt, fill: glow, note)
    ]))
    #place(left + bottom, dx: 18mm, dy: -14mm, wordmark(18pt, fill: paper))
  ]
  body
}

// A slide of a single thought, on the dark ground.
#let pause(body) = page(fill: ink, footer: none, align(horizon, text(size: 34pt, weight: "bold", fill: paper, tracking: -0.02em, body)))
