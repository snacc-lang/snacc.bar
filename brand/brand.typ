// The parts every piece is made of. `--input palette=` picks one of palettes.json.
#let chosen = sys.inputs.at("palette", default: "midnight")
#let palette = json("palettes.json").at(chosen)
#let tagline = toml("../words.toml").line
#let (paper, ink, accent, glow) = ("paper", "ink", "accent", "glow").map(role => rgb(palette.at(role).hex))
#let serif = "TeX Gyre Schola"
#let mono = "Latin Modern Mono"

// An animal in one colour: its lines on a light ground, the light between them on a dark one.
#let animal(name, dark: false, fill: auto, ..size) = {
  let colour = if fill != auto { fill } else if dark { paper } else { ink }
  let svg = read("cut/prints/" + name + if dark { "-light" } else { "-ink" } + ".svg")
  image(bytes(svg.replace("#000000", colour.to-hex())), format: "svg", ..size)
}

#let wordmark(size, fill: ink) = text(font: serif, weight: "bold", size: size, fill: fill, tracking: -0.025em, top-edge: "bounds", bottom-edge: "bounds")[snacc]

// The animals stand on the word, their feet a little into it.
#let standing(size, name: "pair", dark: false) = context {
  let word = wordmark(size, fill: if dark { paper } else { ink })
  let wide = measure(word).width
  stack(spacing: -0.02 * size, box(width: wide, align(center, animal(name, dark: dark, width: 0.88 * wide))), word)
}

// The head at the right edge of a page, from top to bottom. A little larger than it, so that the ground it sits on stays outside.
#let edge(dark: false, dx: 0pt) = place(right + top, dx: dx, animal("square", dark: dark, height: 107%))

#let portrait(size) = box(width: size, height: size, fill: paper, radius: 50%, clip: true, animal("portrait", width: size))

// For where an animal is too fine.
#let initial(size, dark: false) = circle(radius: size/2, fill: if dark { glow } else { accent }, inset: 0pt, align(center + horizon,
  text(font: serif, weight: "bold", size: size * 1.12, fill: if dark { ink } else { paper }, top-edge: "bounds", bottom-edge: "bounds")[s]))

// A caption as under an old plate.
#let caption(name, latin, note, fill: auto) = text(font: serif, size: 0.8em, ..if fill != auto { (fill: fill) })[#name (#emph(latin)). #note]
