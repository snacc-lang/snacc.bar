// One picture for each `--input piece=`. `draw` makes them all.
#import "brand.typ": *

#let piece = sys.inputs.at("piece", default: "card")

#let bare(body, margin: 0pt) = { set page(width: auto, height: auto, margin: margin, fill: none); body }

#let sized = 92mm // makes a logo 280 mm wide, the width of a chest
#let chipmunk = (caption("Eastern chipmunk", "Tamias striatus", "With acorn."),)
#let ground(dark) = if dark { ink } else { paper }
#let front(dark) = if dark { paper } else { ink }
#let sheet(width, height, dark) = (width: width, height: height, margin: 0pt, fill: ground(dark))

// Square, and safe to be cut to a circle.
#let avatar(dark, wide: 94%) = {
  set page(..sheet(256pt, 256pt, dark))
  place(center + horizon, animal("portrait", dark: dark, width: wide))
}

// For sites that show it as a square, like GitHub.
#let square(dark) = {
  set page(..sheet(256pt, 256pt, dark))
  place(top + left, animal("square", dark: dark, width: 100%))
}

// The preview of a link: 1280 by 640 pixels.
#let card(dark, size, body, note) = {
  set page(..sheet(640pt, 320pt, dark))
  place(right + horizon, dx: 74pt, animal("portrait", dark: dark, width: 372pt))
  place(left + top, dx: 44pt, dy: 60pt, wordmark(if size > 20pt { 44pt } else { 92pt }, fill: front(dark)))
  place(left + top, dx: 46pt, dy: if size > 20pt { 124pt } else { 156pt }, block(width: 270pt, text(font: serif, size: size, fill: front(dark), body)))
  place(left + bottom, dx: 46pt, dy: -40pt, block(width: 270pt, text(font: serif, size: 14pt, fill: if dark { glow } else { accent }, note)))
}

// The head of a profile: 1500 by 500. The avatar covers its lower left, and phones cut its sides.
#let banner(dark) = {
  set page(..sheet(750pt, 250pt, dark))
  place(center + horizon, stack(dir: ltr, spacing: 44pt, align(horizon, wordmark(88pt, fill: front(dark))), align(horizon, animal("pair", dark: dark, width: 270pt))))
}

// The animals sit on the lower edge, and the rest is left to the windows.
#let desk(dark) = {
  set page(..sheet(1920pt, 1080pt, dark))
  place(right + bottom, dx: -120pt, dy: 6pt, animal("pair", dark: dark, width: 760pt))
}
#let phone(dark) = {
  set page(..sheet(645pt, 1398pt, dark))
  place(center + bottom, dy: 150pt, dx: 90pt, animal("portrait", dark: dark, width: 800pt))
}

// One on a page. Every page is 3 mm larger than the sticker on each side, for the knife.
#let stickers = {
  let bleed = 3mm
  let sticker(width, height, fill, body) = page(width: width + 2*bleed, height: height + 2*bleed, margin: bleed, fill: fill, align(center + horizon, body))
  sticker(60mm, 60mm, paper, animal("portrait", width: 54mm))
  sticker(60mm, 60mm, ink, animal("portrait", dark: true, width: 54mm))
  sticker(80mm, 64mm, paper, standing(24mm))
  sticker(80mm, 64mm, ink, standing(24mm, dark: true))
  sticker(70mm, 24mm, ink, wordmark(17mm, fill: paper))
}

#let pieces = (
  word: () => bare(wordmark(100pt)),
  word-dark: () => bare(wordmark(100pt, fill: paper)),
  logo: () => bare(standing(100pt), margin: 4pt),
  logo-dark: () => bare(standing(100pt, dark: true), margin: 4pt),
  small: () => bare(standing(100pt, name: "single"), margin: 4pt),
  small-dark: () => bare(standing(100pt, name: "single", dark: true), margin: 4pt),
  pair: () => bare(animal("pair", width: 400pt)),
  pair-dark: () => bare(animal("pair", dark: true, width: 400pt)),
  single: () => bare(animal("single", width: 400pt)),
  single-dark: () => bare(animal("single", dark: true, width: 400pt)),
  portrait: () => bare(animal("portrait", width: 300pt)),
  portrait-dark: () => bare(animal("portrait", dark: true, width: 300pt)),
  icon: () => bare(portrait(256pt)),
  letter: () => bare(initial(256pt)),
  letter-dark: () => bare(initial(256pt, dark: true)),
  avatar: () => avatar(false),
  avatar-dark: () => avatar(true),
  square: () => square(false),
  square-dark: () => square(true),
  maskable: () => avatar(false, wide: 72%),
  card: () => card(false, 20pt, tagline, ..chipmunk),
  card-dark: () => card(true, 20pt, tagline, ..chipmunk),
  title: () => card(true, 25pt, strong(sys.inputs.at("title", default: "What the line says")), sys.inputs.at("note", default: "A title for a post, a talk or a release")),
  banner: () => banner(false),
  banner-dark: () => banner(true),
  desk: () => desk(false),
  desk-dark: () => desk(true),
  phone: () => phone(false),
  phone-dark: () => phone(true),
  print: () => bare(standing(sized, dark: false)),
  print-dark: () => bare(standing(sized, dark: true)),
  stickers: () => stickers,
)

#(pieces.at(piece))()
