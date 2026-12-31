"""Makes what a website needs, from the pictures that `draw` made: `uv run web.py`."""
# /// script
# requires-python = ">=3.11"
# dependencies = ["fonttools[woff]", "pillow"]
# ///
import json
import re
import subprocess
import tomllib
from pathlib import Path

from fontTools.ttLib import TTFont
from PIL import Image

HERE = Path(__file__).parent
ROOT = HERE.parent
MADE, WEB = ROOT / "made", ROOT / "made/web"
ICONS = {"touch.png": ("avatar", 180), "icon-192.png": ("avatar", 192), "icon-512.png": ("avatar", 512), "maskable-512.png": ("maskable", 512)}
TONES = 32  # enough for two colours and the edges between them
FACES = {  # file: family in CSS, name of the typeface, weight, style
    "schola-regular": ("snacc serif", "TeX Gyre Schola:style=Regular", 400, "normal"),
    "schola-italic": ("snacc serif", "TeX Gyre Schola:style=Italic", 400, "italic"),
    "schola-bold": ("snacc serif", "TeX Gyre Schola:style=Bold", 700, "normal"),
    "mono-regular": ("snacc mono", "LM Mono 10:style=10 Regular", 400, "normal"),
}


def icons():
    for name, (piece, size) in ICONS.items():
        Image.open(WEB / f".{piece}.png").convert("RGB").resize((size, size), Image.LANCZOS).quantize(TONES).save(WEB / name, optimize=True)
    letter = Image.open(WEB / ".letter.png")
    letter.save(WEB / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    # one file for both: the browser shows the letter that fits its own colours
    day, night = ((WEB / f".letter{kind}.svg").read_text() for kind in ("", "-dark"))
    head, inside = re.match(r"(<svg[^>]*>)(.*)</svg>", day, re.S).groups()
    other = re.match(r"<svg[^>]*>(.*)</svg>", night, re.S)[1]
    style = "<style>.night{display:none}@media(prefers-color-scheme:dark){.day{display:none}.night{display:inline}}</style>"
    (WEB / "favicon.svg").write_text(f'{head}{style}<g class="day">{inside}</g><g class="night">{other}</g></svg>\n')


def manifest(colours, words):
    sizes = [("icon-192.png", "192x192", "any"), ("icon-512.png", "512x512", "any"), ("maskable-512.png", "512x512", "maskable")]
    page = {"id": "/", "name": words["name"], "short_name": words["name"], "description": words["about"], "lang": "en", "start_url": "/", "display": "browser",
            "background_color": colours["paper"], "theme_color": colours["ink"],
            "icons": [{"src": src, "sizes": size, "type": "image/png", "purpose": purpose} for src, size, purpose in sizes]}
    (WEB / "site.webmanifest").write_text(json.dumps(page, indent=2) + "\n")


def sheet(colours, code):
    faces = ""
    for file, (family, name, weight, style) in FACES.items():
        found = subprocess.run(["fc-match", "-f", "%{family}|%{file}", name], check=True, capture_output=True, text=True).stdout
        families, path = found.split("|")
        if name.split(":")[0] not in families:
            raise SystemExit(f"the typeface {name} is not installed")
        font = TTFont(path, recalcTimestamp=False)  # the same bytes every time
        font.flavor = "woff2"
        font.save(WEB / f"{file}.woff2")
        faces += f'@font-face {{ font-family: "{family}"; src: url("{file}.woff2") format("woff2"); font-weight: {weight}; font-style: {style}; font-display: swap; }}\n'
    names = "".join(f"    --{role}: {colour};\n" for role, colour in colours.items())
    names += "".join(f"    --code-{role}: light-dark({by['day']['hex']}, {by['night']['hex']});\n" for role, by in code.items())
    (WEB / "brand.css").write_text(f"""/* Made by brand/draw from brand/palettes.json. TeX Gyre Schola and Latin Modern are free, under the GUST Font License. */
{faces}
:root {{
    color-scheme: light dark;
{names}    --serif: "snacc serif", "Century Schoolbook", Georgia, serif;
    --mono: "snacc mono", ui-monospace, monospace;
    --ground: light-dark(var(--paper), var(--ink));
    --text: light-dark(var(--ink), var(--paper));
    --link: light-dark(var(--accent), var(--glow));
}}
body {{ background: var(--ground); color: var(--text); font-family: var(--serif); }}
a {{ color: var(--link); }}
code, pre {{ font-family: var(--mono); }}
""")


def pictures():
    # lossless, and far smaller than the PNG
    for kind in ("", "-dark"):
        Image.open(MADE / f"midnight/single{kind}.png").save(WEB / f"single{kind}.webp", lossless=True, method=6)
    # these are kept in the repository
    for path in (MADE / "midnight/logo.png", MADE / "midnight/logo-dark.png", MADE / "social/card.png"):
        image = Image.open(path)
        image.quantize(TONES, method=Image.Quantize.FASTOCTREE).save(path, optimize=True)


if __name__ == "__main__":
    palettes = json.loads((HERE / "palettes.json").read_text())
    colours = {role: colour["hex"] for role, colour in palettes["midnight"].items()}
    icons()
    manifest(colours, tomllib.loads((ROOT / "words.toml").read_text()))
    sheet(colours, palettes["code"])
    pictures()
    for part in WEB.glob(".*"):
        part.unlink()
