# Decisions

## Brand
How to use it is in `brand/guide.typ`, which `./brand/draw` turns into `made/guide.pdf`. This is why it is so.

| Decision | Why |
|---|---|
| The mascot is a chipmunk with a package, cut out of an old engraving | It eats and it hoards, and it is called snacc. Drawings made by a program looked generated, and were thrown away |
| Only plates in the public domain | They can be changed and shipped without a licence travelling along |
| The brand is a species in a field guide: engraving, caption, ink on paper | It follows from the picture, and leaves little to decide later |
| The animals stand on the word | In small letters `snacc` has no letter that rises above the others |
| Century Schoolbook, in the free cut TeX Gyre Schola | It was drawn for learning to read |
| The line under the name is "A friendly little programming language." | It says what snacc is, and sounds like people and not like a company |
| SAM 2.1 finds the animals, ViTMatte cuts out the hair, potrace makes curves of it | Outlines clicked by hand looked cheap, most of all on dark. The cut-outs are kept, since the models are large and need another machine |
| On dark, only the light between the lines is printed, and the ground is the ink | A filled animal with a rim looked like a sticker |
| The colours are from Werner's Nomenclature of Colours | Naturalists described animals by it. The values are those of `Graphics::ColorNames::Werner` |
| Four colours in a palette: paper, ink, and an accent for each | One accent cannot be read on both. Text has a contrast of at least 4.5 to 1 |
| Midnight, Prussian blue on the white of skimmed milk, is the palette | Chosen by eye among seven, all from Werner |
| Mono, plain black and white, where there is no colour | One-colour printing, and pages with colours of their own |
| No negatives | Tried, and ugly: the eyes turn white |
| The chipmunk in braille has an outline, and four tones in an even pattern | Without the outline its dark back is lost in a dark terminal, and finer tones turn to noise |
| The front page opens with the whole engraving, and the word stands between the forest and the animals | A table of code and explanations was true and dull. The sites that stay in mind, like Playdate and Stripe Press, begin with one scene. The scene is the plate itself, taken apart by `brand/cut/scene.py`, so nothing in it is drawn by us |
| The camera goes into the eye on the way down, and the introduction opens in the pupil | The owner liked the zoom, and of everything below the plate only the introduction. So the two are one page, with one movement in between. Closing the pupil first and opening it again looked like two transitions |
| No editor on the front page | It had one, with the real compiler in an emulator. It looked like raw text with improvised buttons, and was hard to edit |
| No text that lights up while scrolling | It read like the page of a startup |
| Only transforms and one canvas change while scrolling | With masks on whole pictures it lagged |
| Nothing moves for somebody who wants less motion | The introduction stands below the plate, as it does without a script |
| No cards, badges or logo walls, and no library | One script, `dive.js`, moves the page |
| The introduction reads like a chapter of a textbook: text on the left, its programs and figures on the right, exercises | A cover with dark bands and slogans looked like that of a startup. We would rather teach than sell |
| An answer folds out under its exercise | At the end of the page nobody found it, and it looked lost there |
| `site/pages` is plain HTML and one stylesheet | A page can be read and changed without knowing a tool. `pack.py` adds the head, colours the code and gathers the files they link to |
| The documentation is `/manual`, made by `snacc doc --html` out of `docs/spec` and the library, with `brand.css` and a few lines behind its own style | One source for the text, and the site of a package looks the same without the brand. It is not at `/docs`, since its pages keep their paths, and `docs/docs/tour` looked odd |
| Slides and reports are plain Typst, with no package | There are no steps within a slide, so a page is enough |
| Code on the website has three colours, from Werner too: words, text and numbers, types | The owner missed them. `site/paint.py` takes them from the tree-sitter grammar, which the gate holds to the compiler. A message is taken from the compiler itself, with the colours that it gives it in a terminal. In print code keeps the colour of the text |
| Under 48 pixels the icon is the letter s | The engraving turns to grey, and the eye alone looked like a leaf |
| The introduction talks to the reader, in the field's terms | The owner found the first version verbose and childish, and the terse one after it cold. Each thing is still said once, and an enum is called an enum. The guide and the help stay terse |
| Sizes are rounded, and `check.py` allows 25 % | The exact size changes with every version |
| One name, `snacc`, for the language and the tool. Not `snac` | That is a server for the fediverse, with a command of the same name in most distributions |
| `brand/draw` makes everything, and the colours stand in `brand/palettes.json` alone. What no page links to is built, not kept | A change is made once, and the repository stays small |
| `site/check.py` runs what the website shows | The language changes, and three of its examples were wrong within an hour |

### Plate
`brand/cut/plate.jpg` is by Gustav Mützel, 1839 to 1893, for Brehms Tierleben. It is `Hackee-drawing.jpg` from Wikimedia Commons, and marked there as public domain.

## Website
| Decision | Why |
|---|---|
| A repository of its own, which is told where snacc is | A text changes when the compiler does not. Everything that needs snacc takes a checkout as its argument, so there is no fixed path |
| `brand/` is what the pictures are made from, `site/` the website, `made/` what comes out of both | `brand/draw` needs no snacc, and `site/pack.py` draws nothing |
| `words.toml` has the name, the line and what each page says of itself. The pages, the pictures and the manifest read it | The line stood in five files, and one of them was always behind |
| `site/pack.py` writes the head of each page, those of the manual too | 324 pages of the manual come from `snacc doc --html`, which knows no address and no brand |
| A page of the manual is described by how it begins, or by its place when that says nothing | Examples and error codes begin with a program. Nobody writes 324 descriptions, and nobody would keep them true |
| The front page is a `WebSite`, a `ComputerLanguage` and a `SoftwareSourceCode` | Google takes the name of a site from the first. The second is what snacc is, but has no field for the source or the licence, and the third has. `SoftwareApplication` wants a price and ratings |
| Addresses in `canonical` and in the sitemap have no `.html` | Cloudflare Pages sends those with it on to those without |
| Fonts and `.webp` pictures are published with a hash in their name and kept for a year. All else is asked for again | Styles, scripts and logos keep their names, because others may link to them |
| The policy allows only files of the site itself, and `made/` has none | No page needs more. A browser shows a PDF in a page of its own, which the policy would break |
| `check.py` tries every rule about the head on a page that breaks it, each time it runs | A check that never fails says nothing |
| CI draws everything too | `made/` is 40 MB and mostly not kept, and a picture that can no longer be drawn should be noticed |

## Open
- What others may do with the name and the logo. The brand guide says how to use them, and not who may.
- When and how the website is published from CI.
