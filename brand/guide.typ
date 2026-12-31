// The brand guide. `draw` makes it.
#import "brand.typ": *

#set document(title: "The snacc brand", date: none)
#set page(width: 240mm, height: 150mm, margin: (x: 18mm, y: 16mm), fill: paper)
#set text(font: serif, size: 10pt, fill: ink, lang: "en")
#set par(leading: 0.7em, spacing: 1em)
#show heading: set text(size: 21pt, weight: "bold", tracking: -0.02em)
#show heading: set block(below: 1.1em)
#set list(marker: text(fill: accent)[•], spacing: 0.8em)
#show raw: set text(font: mono, size: 10pt)

#let note(body) = text(size: 8.5pt, fill: accent, body)
#let shade(fill, body, ..size) = block(fill: fill, width: 100%, ..size, align(center + horizon, body))

// Cover
#page(margin: 0pt)[
  #place(right + horizon, dx: 24mm, animal("portrait", width: 158mm))
  #place(left + horizon, dx: 18mm, dy: -4mm, wordmark(82pt))
  #place(left + bottom, dx: 18mm, dy: -16mm, note[Brand guide])
]

= Concept
#grid(columns: (1fr, 1.25fr), gutter: 14mm,
  [
    The style is a plate in a field guide: engraving, caption, ink on paper.

    *Genuine.* Only 19th-century engravings, cut out and never redrawn.

    *Plain.* Few parts, each with a job.

    Where there is room for one line, it is:

    #text(size: 12.5pt)[#emph(tagline)]
  ],
  align(center + horizon, [
    #animal("pair", width: 100%)
    #v(2mm)
    #caption("Eastern chipmunk", "Tamias striatus", "Two thirds of natural size.")
    #v(-1mm)
    #note[Gustav Mützel, for Brehms Tierleben]
  ]))

#pagebreak()
= Logo
#grid(columns: (1.5fr, 1fr, 1fr), rows: (62mm, auto), column-gutter: 8mm, row-gutter: 4mm,
  align(center + horizon, standing(78pt)),
  align(center + horizon, standing(46pt, name: "single")),
  align(center + horizon, stack(dir: ltr, spacing: 8mm, portrait(30mm), align(horizon, initial(10mm)))),
  [*Pair.* The default. At least 60 mm or 240 px wide.],
  [*Single.* Down to 25 mm or 100 px. Below that, the wordmark alone.],
  [*Portrait.* Icons and avatars. Below 48 px, the letter.],
)
#v(1fr)
Clear space: the width of the letter n on every side. The name is always lowercase, also at the start of a sentence.

#pagebreak()
= Colour and typography
#let swatch(name, colour, on, use) = block(fill: colour, width: 100%, height: 34mm, inset: 4mm, stroke: if colour == paper { 0.5pt + ink }, text(fill: on)[
  *#(upper(name.first()) + name.slice(1))* \ #text(font: mono, size: 9pt, colour.to-hex())
  #v(1fr)
  #text(size: 8.5pt, use)
])
#grid(columns: (1fr,) * 4, gutter: 5mm,
  swatch(palette.ink.name, ink, paper, [Text, dark background]),
  swatch(palette.paper.name, paper, ink, [Light background, print on dark]),
  swatch(palette.accent.name, accent, paper, [Captions and links, on light]),
  swatch(palette.glow.name, glow, ink, [Captions and links, on dark]))
#v(4mm)
#grid(columns: (1.15fr, 1fr), gutter: 12mm,
  [
    #text(size: 25pt, weight: "bold", tracking: -0.02em)[Century Schoolbook]
    #v(-2mm)
    Set in TeX Gyre Schola, its free version: bold for the name and headings, regular for text, _italic_ for Latin names.
  ],
  [
    ```
    mut total := 0
    for n in 1..11 {
        total += n * n
    }
    ```
    Code: Latin Modern Mono, no highlighting.
  ])
#v(1fr)
#note[Colours from Werner's Nomenclature of Colours. One accent at a time, never on an animal.]
#v(-1mm)
#note[*Mono*, black and white, is for one-colour printing and for pages with their own colours.]

#pagebreak()
= Usage
#grid(columns: (90mm, 1fr, 1fr), gutter: 6mm,
  box(stroke: 0.5pt + ink, image("../made/social/card.png", width: 100%)),
  shade(ink, height: 45mm, standing(38pt, dark: true)),
  shade(black, height: 45mm, image("../made/mono/logo-dark.png", width: 38mm)),
)
#v(2mm)
#grid(columns: (1fr, 1fr), gutter: 12mm,
  [
    *Do*
    - Caption every animal: name, Latin name, one fact.
    - Show it whole or as the portrait.
    - Print in one colour: the lines on light, the highlights on dark.
  ],
  [
    *Don't*
    - Invert an animal.
    - Rotate, flip, colour, redraw or decorate it.
    - Place it on a photograph.
    - Add animals from other sources than Brehms Tierleben.
  ])
#v(1fr)

#pagebreak()
= Files
#set text(size: 9pt)
#show raw: set text(size: 9pt)
#table(columns: (auto, auto, 1fr), stroke: none, inset: (x: 0mm, y: 1.35mm), column-gutter: 7mm,
  table.hline(stroke: 0.5pt),
  table.header([*Use*], [*File*], [*Contents*]),
  table.hline(stroke: 0.5pt),
  [Page, readme], [`midnight/logo`, `small`, `word`], [Logos, each with a `-dark` version],
  [Figure], [`midnight/pair`, `single`, `portrait`], [Animals, transparent background],
  [One colour], [`mono/`], [The same in black and white],
  [Web], [`web/`], [Icons, `brand.css`, fonts],
  [Website], [`site/`], [Source of snacc.bar],
  [Social media], [`social/`], [Banner, link preview, `avatar` for sites that cut a circle, `square` for the others],
  [Post, release], [`./brand/title "Title" "Note" file`], [Card with a custom title],
  [Talk], [`brand/templates/slides.typ`], [Slides, example in `talk.typ`],
  [Report, letter], [`brand/templates/paper.typ`], [Document, example in `report.typ`],
  [Shirt, sticker], [`print/`], [Vector PDF. Stickers have 3 mm bleed],
  [Wallpaper], [`desk/`], [4K and phone],
  [Terminal], [`terminal.txt`], [Mascot in braille],
  table.hline(stroke: 0.5pt),
)
#v(1fr)
#note[Generated files are in `made`, sources in `brand`. `./brand/draw` regenerates everything.]
