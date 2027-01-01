// The brand guide. `draw` makes it.
#import "brand.typ": *

#set document(title: "The snacc brand", date: none)
#set page(width: 240mm, height: 150mm, margin: (x: 18mm, y: 16mm), fill: paper)
#show: written.with(10pt)
#show heading: set text(size: 22pt)
#show heading: set block(below: 1em)

#let note(body) = text(size: 8.5pt, fill: ink.transparentize(25%), body)
#let on(fill, body, ..size) = block(fill: fill, width: 100%, radius: 2mm, ..size, align(center + horizon, body))

// Cover
#page(margin: 0pt, fill: field)[
  #edge(dx: 24mm)
  #place(left + horizon, dx: 18mm, dy: -4mm, wordmark(82pt))
  #place(left + bottom, dx: 18mm, dy: -16mm)[Brand guide]
]

= Logo
#grid(columns: (1.5fr, 1fr, 1fr), column-gutter: 5mm, row-gutter: 4mm,
  on(field, height: 62mm, standing(70pt)),
  on(field, height: 62mm, standing(42pt, name: "single")),
  on(ink, height: 62mm, stack(dir: ltr, spacing: 6mm, portrait(26mm), align(horizon, initial(10mm, dark: true)))),
  [*Pair.* The default. At least 60 mm or 240 px wide.],
  [*Single.* Down to 25 mm or 100 px. Below that, the wordmark alone.],
  [*Portrait.* Icons and avatars. Below 48 px, the letter.],
)
#v(1fr)
Clear space: the width of the letter n on every side. The name is always lowercase, also at the start of a sentence.

#pagebreak()
= Colour
#let swatch(colour, on, use) = block(fill: rgb(colour.hex), width: 100%, height: 72mm, inset: 4mm, stroke: if rgb(colour.hex) == paper { 0.5pt + ink.transparentize(75%) }, text(fill: on)[
  *#(upper(colour.name.first()) + colour.name.slice(1))* \ #text(font: mono, size: 9.5pt, colour.hex)
  #v(1fr)
  #text(size: 8.5pt, use)
])
#grid(columns: (5fr, 4fr, 2fr, 1.6fr, 1.6fr), gutter: 0pt,
  swatch(palette.field, ink, [The ground of the brand, and of what a program prints]),
  swatch(palette.ink, field, [Text, prints, and the ground of code]),
  swatch(palette.paper, ink, [Pages to read]),
  swatch(palette.accent, paper, [Links, on light]),
  swatch(palette.glow, ink, [Links, on dark]))
#v(1fr)
By night the two large ones change places: the ground is #palette.ink.name, and the lines are #palette.field.name.
#v(-1mm)
#note[*Mono*, black and white, is for one-colour printing and for pages with their own colours.]

#pagebreak()
= Typography
#grid(columns: (1.15fr, 1fr), gutter: 12mm,
  [
    #v(2mm)
    #text(font: serif, size: 24pt, weight: "bold", tracking: -0.02em)[Century Schoolbook]
    #v(-3mm)
    TeX Gyre Schola Bold, for the name and for headings.
    #v(5mm)
    #text(size: 22pt)[Franklin Gothic]
    #v(-2mm)
    Libre Franklin, for everything that is read. Both were drawn by Morris Fuller Benton, for the same foundry.
  ],
  [
    ```
    mut total := 0
    for n in 1..11 {
        total += n * n
    }
    ```
    #v(-2mm)
    #block(fill: field, radius: 0.5em, inset: 1em, width: 100%, text(font: mono, size: 1.05em)[385])
    Commit Mono. Code stands on #palette.ink.name, and what it prints on #palette.field.name.
  ])

#pagebreak()
= Usage
#grid(columns: (90mm, 1fr, 1fr), gutter: 5mm,
  image("../made/social/card.png", width: 100%),
  on(ink, height: 45mm, standing(38pt, dark: true)),
  on(black, height: 45mm, image("../made/mono/logo-dark.png", width: 38mm)),
)
#v(3mm)
#grid(columns: (1fr, 1fr), gutter: 12mm,
  [
    *Do*
    - Use the engravings as they are: cut out, never redrawn.
    - Show an animal whole, or as the portrait.
    - Print in one colour: the lines on light, the highlights on dark.
  ],
  [
    *Don't*
    - Invert an animal. Its eyes turn white.
    - Rotate, flip or decorate it.
    - Place it on a photograph.
    - Add animals from other sources than Brehms Tierleben.
  ])

#pagebreak()
= Files
#set text(size: 9pt)
#table(columns: (auto, auto, 1fr), stroke: none, inset: (x: 0mm, y: 1.35mm), column-gutter: 7mm,
  table.header([*Use*], [*File*], [*Contents*]),
  [Page, readme], [`colour/logo`, `small`, `word`], [Logos, each with a `-dark` version],
  [Figure], [`colour/pair`, `single`, `portrait`], [Animals, transparent background],
  [One colour], [`mono/`], [The same in black and white],
  [Icons], [`public/`], [Favicon, touch icon, icons of the web manifest],
  [Website], [`src/`], [Source of snacc.bar],
  [Social media], [`social/`], [Banner, link preview, `avatar` for sites that cut a circle, `square` for the others],
  [Post, release], [`./brand/title "Title" "Note" file`], [Card with a custom title],
  [Talk], [`brand/templates/slides.typ`], [Slides, example in `talk.typ`],
  [Report, letter], [`brand/templates/paper.typ`], [Document, example in `report.typ`],
  [Shirt, sticker], [`print/`], [Vector PDF. Stickers have 3 mm bleed],
  [Wallpaper], [`desk/`], [4K and phone],
  [Terminal], [`src/assets/brand/chipmunk.txt`], [Mascot in braille],
)
#v(1fr)
#note[Files without a folder are in `made`, and `pnpm draw` makes them from `brand`.]
