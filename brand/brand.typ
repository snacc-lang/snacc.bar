// The parts every piece is made of. `--input palette=` picks one of palettes.json.
#let chosen = sys.inputs.at("palette", default: "colour")
#let palette = json("palettes.json").at(chosen)
#let tagline = toml("../words.toml").line
#let (field, ink, paper, accent, glow) = ("field", "ink", "paper", "accent", "glow").map(role => rgb(palette.at(role).hex))
#let serif = "TeX Gyre Schola"
#let sans = "Libre Franklin"
#let mono = "CommitMonoV143"

// An animal in one colour: its lines on a light ground, the light between them on a dark one.
#let animal(name, dark: false, fill: auto, ..size) = {
  let colour = if fill != auto { fill } else if dark { field } else { ink }
  let svg = read("cut/prints/" + name + if dark { "-light" } else { "-ink" } + ".svg")
  assert(svg.starts-with("<svg "), message: name + " is no print")
  image(bytes(svg.replace("<svg ", "<svg fill=\"" + colour.to-hex() + "\" ", count: 1)), format: "svg", ..size)
}

#let wordmark(size, fill: ink) = text(font: serif, weight: "bold", size: size, fill: fill, tracking: -0.025em, top-edge: "bounds", bottom-edge: "bounds")[snacc]

// The animals stand on the word, their feet a little into it.
#let standing(size, name: "pair", dark: false) = context {
  let word = wordmark(size, fill: if dark { field } else { ink })
  let wide = measure(word).width
  stack(spacing: -0.02 * size, box(width: wide, align(center, animal(name, dark: dark, width: 0.88 * wide))), word)
}

// The head at the right edge of a page, from top to bottom. A little larger than it, so that the ground it sits on stays outside.
#let edge(dark: false, dx: 0pt) = place(right + top, dx: dx, animal("square", dark: dark, height: 107%))

#let portrait(size) = box(width: size, height: size, fill: field, radius: 50%, clip: true, animal("portrait", width: size))

// For where an animal is too fine.
#let initial(size, dark: false) = circle(radius: size/2, fill: if dark { field } else { ink }, inset: 0pt, align(center + horizon,
  text(font: serif, weight: "bold", size: size * 1.12, fill: if dark { ink } else { field }, top-edge: "bounds", bottom-edge: "bounds")[s]))

// A caption as under an old plate.
#let caption(name, latin, note, fill: auto) = text(font: sans, size: 0.8em, ..if fill != auto { (fill: fill) })[#name (#emph(latin)). #note]

// Text, and code on a panel of ink, as on the website.
#let written(size, body) = {
  set text(font: sans, size: size, fill: ink, lang: "en")
  set par(leading: 0.72em, spacing: 1.1em)
  set list(marker: text(fill: accent)[•], spacing: 0.8em)
  show heading: set text(font: serif, weight: "bold", tracking: -0.02em)
  show strong: set text(weight: "semibold")
  show link: set text(fill: accent)
  show raw: set text(font: mono, size: 1.15em)
  show raw.where(block: true): it => block(fill: ink, radius: 0.5em, inset: 1em, width: 100%, text(fill: paper, it))
  body
}
