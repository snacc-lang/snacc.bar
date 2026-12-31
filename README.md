<h1 align="center">
  <img src="made/midnight/logo.png#gh-light-mode-only" alt="snacc" width="380">
  <img src="made/midnight/logo-dark.png#gh-dark-mode-only" alt="snacc" width="380">
</h1>

The website and the brand of [snacc](https://github.com/snacc-lang/snacc), a friendly little programming language. It's live at [snacc.bar](https://snacc.bar).

| Path | What's in it |
|---|---|
| `words.toml` | the name, the headline and what each page says about itself. Change them here, nowhere else |
| `brand/` | colours, the engraving, the guide, templates for slides and documents |
| `site/` | the pages (`site/pages`) and the scripts that check them and pack them |
| `made/` | everything the two above produce. Only a few files are committed |

Why things are the way they are is in [decisions](docs/decisions.md).

## Building it

You need a checkout of snacc with its compiler built (`./build` in there), since the docs come from it.

```sh
./brand/draw                 # all pictures, about 40 seconds
python3 site/check.py ../snacc  # are the pages still true?
python3 site/pack.py ../snacc   # the whole site, in made/site
```

`check.py` compiles and runs the programs on the front page, then compares what they print with what the page says (the language still changes, this breaks more often than you'd think). A second argument picks another compiler than `../snacc/bin/snacc`.

`draw` wants [Typst](https://typst.app), [uv](https://docs.astral.sh/uv), potrace, fontconfig, TeX Gyre Schola and Latin Modern. `check.py` and `pack.py` want Python 3.12 and [tree-sitter](https://tree-sitter.github.io).

Need a card for a post? `./brand/title "Title" "Note" card.png`. For slides, copy `brand/templates/talk.typ` and run `typst compile --root . brand/templates/talk.typ`.

## License

The code is under the Boost Software License 1.0, see [LICENSE](LICENSE).

The chipmunks were engraved by Gustav Mützel (1839 to 1893) for Brehms Tierleben, and the engraving is in the public domain.

The fonts are TeX Gyre Schola and Latin Modern Mono, under the [GUST Font License](brand/GUST-FONT-LICENSE.txt). The ones in `made/web` are the same fonts, converted to WOFF2.
