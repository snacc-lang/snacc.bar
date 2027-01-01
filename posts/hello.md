---
title: Hello, snacc!
about: There's a new little programming language, and its first alpha is out.
date: 2027-01-01
---

I wanted a language that I'd enjoy writing, so I made one. It's called snacc, and the first alpha is out today. You can [try it in the browser](/play/) or [install it](/manual/start/).

This program counts the words in a folder of notes:

```parts
use std.fs
use std.strings

// Gets the directory with the notes, and can touch nothing else.
count := (notes: &fs.Dir) -> Result(int) {
    mut words := 0
    for entry in notes.list(".")? {
        if entry.name.ends_with(".md") {
            words += fs.read_str(notes, entry.name)?.words().len()
        }
    }
    Ok(words)
}

main := (sys: System) -> Result {
    notes := sys.fs.dir("notes")?
    sys.stdout.print("{count(&notes)?} words")
    Ok(())
}
```

```output
5 words
```

## What a function can touch

Files, the network, the clock and other programs are all behind [`sys`](/manual/language/system/), and only `main` gets it. Here `count` was given one directory, and nothing else.

If it tries to open another one, it doesn't compile:

```refused
main.sn:7:13: no `sys`: pass it in, as `main := (sys: System)` does [name.scope.unknown]
  7 |     home := sys.fs.dir("/home")?
    |             ^^^
```

If it tries to leave its directory with `notes.list("..")`, it gets an error:

```output
error: ..: path escapes the directory
```

[Packages](/manual/tools/packages/) work the same way: one that needs the network has to get it from you. The exception is [`raw`](/manual/language/raw/), for C and the hardware, which your program has to allow for each package by name.

## The rest of the language

- **No garbage collector**, and memory is still safe. Each value has [one owner](/manual/language/references/), and there are no lifetimes to write.
- **No macros.** Normal code can [run at compile time](/manual/language/compile/).
- **One file**, about 8 MB, with the compiler, the library and [all the tools](/manual/tools/) in it.
- **Written in snacc.** The compiler builds itself in about a second.

If you already know Rust, Go, Python or C, [this page](/manual/guide/coming/) has the same code side by side.

## What's missing

- **Stability.** A program you write today may need a small fix for the next version.
- **An audit.** Nobody from outside has looked at the [crypto](/manual/library/crypto/).
- **A package index.** A package is a git address for now.
- **Answers on the internet.** Ask in the [discussions](https://github.com/snacc-lang/snacc/discussions) if you're stuck.

## How it's tested

We use AI tools to make snacc. Whoever or whatever wrote the code, it has to pass the same two checks:

1. more than 10,000 test programs
2. a [second implementation](https://github.com/snacc-lang/bootstrap), which builds the compiler from its source and has to get the same file, byte for byte

## Your first program

Once it's [installed](/manual/start/):

```sh
snacc package new hello
snacc run hello
```

```output
hello world
```

Then take the [tour](/manual/tour/). If you make something, [show us](https://github.com/snacc-lang/snacc/discussions/categories/show-and-tell)! If something breaks, [open an issue](https://github.com/snacc-lang/snacc/issues).
