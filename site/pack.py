"""Puts the website together in `made/site`: `python3 site/pack.py SNACC [COMPILER]`, after `brand/draw`.

SNACC is a checkout of snacc. Its compiler, `SNACC/bin/snacc` if no other is named, makes the manual, and its grammar gives the programs their colours.
"""
import hashlib, html, json, re, shutil, subprocess, sys
from pathlib import Path
from xml.sax.saxutils import escape

import head, paint
from head import MADE, WORDS

HERE = Path(__file__).parent
PAGES = HERE / 'pages'
FOOTER = HERE / 'footer.html'  # of every page of ours
LINK = re.compile(r'((?:href="|src="|srcset="|url\("))\.\./\.\./made/([^"#]+)"')
FONT = re.compile(r'url\("([^"]+)"\)')
# These get a name that changes with what is in them, so that a browser may keep them for good.
STILL = {'.woff2', '.webp'}


def told():
    """The checkout and the compiler that the command line names."""
    if len(sys.argv) not in (2, 3): sys.exit(f'usage: python3 {sys.argv[0]} SNACC [COMPILER]')
    snacc = Path(sys.argv[1]).resolve()
    compiler = Path(sys.argv[2]).resolve() if len(sys.argv) == 3 else snacc / 'bin/snacc'
    for path in (snacc / 'docs/spec/README.md', compiler):
        if not path.is_file(): sys.exit(f'{path} is not there')
    return snacc, compiler


class Site:
    """The website in the directory `to`. `needed` is what it takes from `made`: where to, and where from."""

    def __init__(self, to, snacc, compiler):
        self.to, self.snacc, self.compiler = to, snacc, compiler
        self.needed, self.pages = {}, []

    def place(self, name):
        """Where a file of `made` is on the site."""
        file = MADE / name
        at = f'still/{file.stem}.{hashlib.sha256(file.read_bytes()).hexdigest()[:12]}{file.suffix}' if file.suffix in STILL else f'made/{name}'
        self.needed[at] = file
        return at

    def write(self, name, text):
        (self.to / name).parent.mkdir(parents=True, exist_ok=True)
        (self.to / name).write_text(text)

    def put(self, page, text):
        """A page with its head, behind the size of its window."""
        begin, view, rest = text.partition('initial-scale=1">')
        if not view: raise SystemExit(f'{page.path} does not say how wide it is')
        self.pages.append(page)
        self.write(f'{page.path}.html', f'{begin}{view}\n{page.head()}{rest}')

    def words(self, messages):
        """All that is text."""
        ours = head.ours()
        for file in sorted(PAGES.iterdir()):
            text = file.read_text().replace('<footer></footer>\n', FOOTER.read_text())
            text = LINK.sub(lambda found: f'{found[1]}{self.place(found[2])}"', text)
            if file.suffix == '.html': self.put(ours[file.stem], paint.page(text, messages, self.snacc))
            else: self.write(file.name, text)
        self.manual()
        sheet = (MADE / 'web/brand.css').read_text()
        self.write('made/web/brand.css', FONT.sub(lambda found: f'url("../../{self.place(f"web/{found[1]}")}")', sheet))
        self.needed.pop('made/web/brand.css')
        for name in re.findall(r'/made/([^"]+)', ''.join(head.ICONS.values())): self.place(name)
        for icon in json.loads((MADE / 'web/site.webmanifest').read_text())['icons']: self.place(f'web/{icon["src"]}')
        self.place(WORDS['card']['file'])
        addresses = ''.join(f'  <url><loc>{escape(page.address)}</loc></url>\n' for page in self.pages if not page.lost)
        self.write('sitemap.xml', f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{addresses}</urlset>\n')
        self.write('robots.txt', f'User-agent: *\nAllow: /\n\nSitemap: {WORDS["address"]}/sitemap.xml\n')

    def manual(self):
        """The compiler makes the manual of `docs/spec` and the library, and gives it a plain style."""
        to = self.to / 'manual'
        subprocess.run([self.compiler, 'doc', '--html', to, '--guide', 'docs/spec/README.md'], cwd=self.snacc, check=True, capture_output=True)
        for file in sorted(to.rglob('*.html')):
            text = file.read_text()
            seen = head.Seen(text)
            page = head.manual(str(file.relative_to(to).with_suffix('')), seen.name, seen.text)
            self.put(page, re.sub(r'<title>.*?</title>', '', text, count=1, flags=re.S))
        brand = FONT.sub(lambda found: f'url("../{self.place(f"web/{found[1]}")}")', (MADE / 'web/brand.css').read_text())
        with (to / 'style.css').open('a') as style: style.write(brand + (HERE / 'manual.css').read_text())

    def files(self):
        """All that is copied."""
        missing = [str(file.relative_to(MADE)) for file in self.needed.values() if not file.exists()]
        if missing: raise SystemExit(f'`brand/draw` has not made these yet: {", ".join(missing)}')
        for at, file in self.needed.items():
            (self.to / at).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy(file, self.to / at)


if __name__ == '__main__':
    import check
    snacc, compiler = told()
    to = MADE / 'site'
    shutil.rmtree(to, ignore_errors=True)
    site = Site(to, snacc, compiler)
    site.words(check.messages(compiler))
    site.files()
    print(f'made/site, {len(site.pages)} pages, {sum(file.stat().st_size for file in to.rglob("*") if file.is_file()) / 1e6:.1f} MB')
