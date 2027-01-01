<h1 align="center">
  <img src="made/colour/logo.png#gh-light-mode-only" alt="snacc" width="380">
  <img src="made/colour/logo-dark.png#gh-dark-mode-only" alt="snacc" width="380">
</h1>

The website and the brand of [snacc](https://github.com/snacc-lang/snacc), a friendly little programming language. It's live at [snacc.bar](https://snacc.bar).

| Path | What's in it |
|---|---|
| `words.toml` | the name, the headline and what each page says about itself. Change them here, nowhere else |
| `src/` | the pages, with [Astro](https://astro.build). `src/manual` turns a snacc checkout into the docs, with [Starlight](https://starlight.astro.build) |
| `src/play/` | the playground: snacc itself as a WebAssembly module, which compiles and runs programs in the browser |
| `brand/` | colours, the engraving, the guide, templates for slides and documents |
| `made/` | what `brand/` produces. Only a few files are committed |
| `tests/` | checks of the built site, against the real compiler |

## Building it

You need Node 24, pnpm, [Typst](https://typst.app), and a checkout of snacc next to this one with its compiler built (`./build` in there), since the docs come from it.

```sh
pnpm install
pnpm draw     # all pictures, about 20 seconds
pnpm playground   # the compiler for /play/, half a minute
pnpm build    # the whole site, in dist
pnpm test     # is it still true?
```

`pnpm dev` shows it while you work, `pnpm check` looks at the types and the style. Set `SNACC` if your checkout lives somewhere else than `../snacc`, and `SNACC_COMPILER` for another compiler than its `bin/snacc`.

The build runs the programs on the front page and puts in what they print, so the page can't lie about that. The tests check the rest: the messages, the sizes, the commands, every link, and that each page says what it is (the language still changes, this breaks more often than you'd think).

Without `pnpm playground` everything else still works, and `/play/` says what it lacks. Run it again when your checkout has a newer compiler. The tests of the page want a browser, which `pnpm exec playwright-core install --only-shell chromium` gets.

The colours are in `brand/palettes.json` and nowhere else. Change them there and run `pnpm draw`: the site, the prints, the icons and the cards all follow.

You don't have to publish anything: what lands on `main` and passes the tests goes online by itself, and every night the site picks up what's new in snacc's docs.

Need a card for a post? `./brand/title "Title" "Note" card.png`. For slides, copy `brand/templates/talk.typ` and run `typst compile --root . brand/templates/talk.typ`.

## Where the chipmunks come from

`brand/cut/plate.jpg` is a scan of the engraving. Some things were made from it once, and only the results are here:

- The cut-outs next to it (`pair.png`, `single.png`, `third.png`, `acorns.png`) are from SAM 2.1, which found the animals, and ViTMatte, which did the fur hair by hair.
- The prints in `brand/cut/prints` are those cut-outs traced with potrace, once for light and once for dark grounds.
- The layers of the front page (`brand/cut/scene`) are the same scan, taken apart into the forest and the animals. They have no colour, only light. `brand/scene.ts` prints them in the palette.
- The braille chipmunk is `src/assets/brand/chipmunk.txt`.

If the engraving changes, these have to be made again. The favicon is the `letter` piece of `brand/pieces.typ`, and `pnpm draw` makes it.

## License

The code is under [the Unlicense](LICENSE).

The chipmunks were engraved by Gustav Mützel (1839 to 1893) for Brehms Tierleben, and the engraving is in the public domain.

The fonts are TeX Gyre Schola, under the [GUST Font License](brand/fonts/TEX-GYRE-SCHOLA-LICENSE.txt), and [Libre Franklin](brand/fonts/LIBRE-FRANKLIN-LICENSE.txt) and [Commit Mono](brand/fonts/COMMIT-MONO-LICENSE.txt), under the SIL Open Font License. `src/assets/fonts` has the same ones as WOFF2, with only the letters that the site needs.

## Blog

A post is a file in `posts/`, and its name is its address:

```md
---
title: The title
about: One line for the list and the feed.
date: 2027-01-31
---
```

One in `drafts/` shows up in `pnpm dev` only, and git ignores it. Without a post the site has no blog.
