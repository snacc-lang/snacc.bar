// An example for `slides.typ`. Copy it to begin a talk.
#import "slides.typ": *
#show: slides.with(title: [snacc], note: tagline)

= Overview
- Self-hosting, for Linux, macOS and Windows
- Static executables, without libc or a linker
- Hello world: about 20 KB

= Example
```
main := (sys: System) {
    mut total := 0
    for n in 1..11 { total += n * n }
    sys.stdout.print("the squares add up to {total}")
}
```
`:=` declares a variable, `mut` makes it mutable.

#pause[`main` gets `sys`, the only way to print or to read a file.]

= Mascot
#grid(columns: (1.3fr, 1fr), gutter: 12mm, align: horizon,
  animal("pair", width: 100%),
  [#caption("Eastern chipmunk", "Tamias striatus", "Two thirds of natural size.", fill: accent)])
