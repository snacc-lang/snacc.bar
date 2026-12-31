// An example for `paper.typ`. Copy it to begin a report.
#import "paper.typ": *
#show: paper-page.with(title: [snacc], date: [Example report])

snacc is a friendly little programming language for Linux, macOS and Windows, written in itself.

= Output
Static executables, without libc or a linker. Hello world is about 20 KB.

```
main := (sys: System) {
    sys.stdout.print("hello")
}
```

= Principles
- A program reaches the outside only through `System`.
- A diagnostic gives the position, the cause and a fix.

#figure(animal("pair", width: 62%), caption: caption("Eastern chipmunk", "Tamias striatus", "Two thirds of natural size."), numbering: none)
