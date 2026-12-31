"""Checks what the website says against the compiler, and what each page says of itself: `python3 site/check.py SNACC [COMPILER]`.

SNACC is a checkout of snacc, and its compiler is `SNACC/bin/snacc` if no other is named. This needs nothing that `brand/draw` makes and that is not kept.
"""
import collections, html, re, subprocess, sys, tempfile, textwrap
from pathlib import Path

import head, pack, paint
from head import MADE, ROOT, WORDS
from pack import PAGES

PAGE = (PAGES / 'index.html').read_text()
# a size in the table is rounded, and may be off by this much
ROUNDING = 0.25


def blocks(name):
    """What stands in the boxes of one kind, as text. A listing has a span for each line."""
    found = re.findall(rf'<pre class="{name}"[^>]*>(.*?)</pre>', PAGE, re.S)
    return [html.unescape(re.sub('<[^>]+>', '', text.replace('</span><span>', '\n'))) for text in found]


def run(compiler, source):
    """What the program prints, or what the compiler says when it refuses it."""
    with tempfile.TemporaryDirectory() as folder:
        main, program = Path(folder) / 'main.sn', Path(folder) / 'program'
        main.write_text(source + '\n')
        made = subprocess.run([compiler, 'build', 'main.sn', '--out', program], cwd=folder, capture_output=True, timeout=10)
        if made.returncode: return (made.stdout + made.stderr).decode().strip()
        return subprocess.run([program], capture_output=True, text=True, timeout=10).stdout.strip()


def laid(compiler, source):
    """The program as `snacc format` lays it out."""
    with tempfile.TemporaryDirectory() as folder:
        main = Path(folder) / 'main.sn'
        main.write_text(source + '\n')
        subprocess.run([compiler, 'format', main], capture_output=True, check=True, timeout=10)
        return main.read_text().rstrip('\n')


def refused(compiler, source):
    """What the compiler has against the program, or nothing."""
    with tempfile.TemporaryDirectory() as folder:
        main = Path(folder) / 'main.sn'
        main.write_text(source)
        made = subprocess.run([compiler, 'build', 'main.sn', '--out', Path(folder) / 'program'], cwd=folder, capture_output=True, text=True, timeout=10)
        return (made.stdout + made.stderr).strip() if made.returncode else ''


def session(snacc, compiler, lines, strict=False):
    """What the last command prints, or why one failed, when all of them are typed in a folder with only the source of the compiler. A `strict` one raises when one fails."""
    with tempfile.TemporaryDirectory() as folder:
        (Path(folder) / 'compiler').symlink_to(snacc / 'compiler')
        for line in lines:
            words = [compiler if word == 'snacc' else word for word in line.split()]
            done = subprocess.run(words, cwd=folder, capture_output=True, text=True, timeout=10)
            if strict: done.check_returncode()
            if done.returncode: return (done.stdout + done.stderr).strip()
        return done.stdout.strip()


def documents():
    """Each program in the guide and the templates, and its file. What stands outside a function is put into `main`."""
    for file in sorted((ROOT / 'brand').rglob('*.typ')):
        for text in re.findall(r'^ *```\n(.*?)^ *```$', file.read_text(), re.S | re.M):
            source = textwrap.dedent(text)
            yield file, source if 'main :=' in source else f'main := (sys: System) {{\n{source}}}'


def weight(compiler):
    """The bytes of a program that only says hello."""
    with tempfile.TemporaryDirectory() as folder:
        for words in (['package', 'new', 'hello'], ['build', 'hello']): subprocess.run([compiler, *words], cwd=folder, capture_output=True, check=True, timeout=10)
        return (Path(folder) / 'hello/hello').stat().st_size


def changed(source, old, new):
    if old not in source: raise SystemExit(f'the page no longer has {old!r} in its program')
    return source.replace(old, new)


def mistakes():
    """The programs whose messages the page shows, in the order of the page."""
    acorns, animals = blocks('listing')
    return re.sub(r'\n +Hare +=>.*', '', animals), changed(acorns, 'mut acorns', 'acorns')


def messages(compiler):
    """What the page shows of each of those, with its colours."""
    return dict(paint.message(compiler, source) for source in mistakes())


def claims(snacc, compiler):
    """Each thing on the page that is not so."""
    acorns, animals = blocks('listing')
    prints = blocks('output')
    six = re.search(r'It prints "([^"]+)"', PAGE)[1]
    for source, said in [
        (acorns, prints[0]), (animals, prints[1]), (changed(acorns, '1..11', '1..4'), six),
    ]:
        got = run(compiler, source)
        if got != said: yield f'the page says\n{said}\nand it is\n{got}'
    for said, (got, _) in zip(blocks('message'), (paint.message(compiler, source) for source in mistakes()), strict=True):
        if got != said: yield f'the page says\n{said}\nand it is\n{got}'
    for source in (acorns, animals):
        got = laid(compiler, source)
        if got != source: yield f'the page has\n{source}\nand `snacc format` makes it\n{got}'
    found = list(documents())
    if not found: yield 'no program was found in the guide and the templates'
    for file, source in found:
        got = refused(compiler, source)
        if got: yield f'{file.relative_to(ROOT)} has a program that is refused\n{got}'
    for fact, size in (('Binary size', compiler.stat().st_size), ('Hello world', weight(compiler))):
        number, unit = re.search(rf'<dt>{fact}</dt><dd>About (\d+) (KB|MB)<', PAGE).groups()
        said = int(number) * {'KB': 1_000, 'MB': 1_000_000}[unit]
        if abs(size - said) > ROUNDING * said: yield f'the page says {number} {unit} for {fact!r}, and it is {size} bytes'
    itself, typed = (text.splitlines() for text in blocks('code session'))
    # what the text mentions has to work as well
    named = [f'snacc {word} hello' for word in ('test', 'build')]
    # what the pages say that it can do, and a command that only works when it is so
    for claim, lines in (('<dd>Linux, macOS, Windows</dd>', ['snacc package new hello', 'snacc build hello --target aarch64-macos', 'snacc build hello --target x86_64-windows']), ('<code>snacc lsp</code>', ['snacc lsp --help']), ('<code>snacc package add</code>', ['snacc package add --help'])):
        if claim not in PAGE: yield f'the page no longer says {claim!r}'
        try: session(snacc, compiler, lines, strict=True)
        except subprocess.CalledProcessError as no: yield f'the page says {claim!r}, and {lines[-1]!r} fails\n{no.stdout}{no.stderr}'
    for lines, said in [(itself, ''), (typed, prints[2]), (typed + named[:1], '✓ 1 passed'), (typed + named, '')]:
        if html.escape(lines[-1]) not in PAGE: yield f'the page no longer has {lines[-1]!r}'
        got = session(snacc, compiler, lines)
        if got != said: yield f'the page says that {lines[-1]!r} prints\n{said}\nand it is\n{got}'
    if (MADE / 'terminal.txt').read_text().rstrip('\n') not in (PAGES / 'pictures.html').read_text():
        yield 'the chipmunk in pictures.html is not the one in made/terminal.txt'
    for page in PAGES.glob('*.html'):
        text = page.read_text()
        for name, part in re.findall(r'href="(\w+\.(?:html|css))?(?:#([^"]+))?"', text):
            to = PAGES / name if name else page
            if not to.exists(): yield f'{page.name} links to {name}, which is not there'
            elif part and f'id="{part}"' not in to.read_text(): yield f'{page.name} links to #{part}, which {to.name} does not have'


def words(snacc, compiler):
    """Each page that says too little of itself, or something else than the others."""
    if WORDS['line'].rstrip('.') not in PAGE: yield f'the front page does not say {WORDS["line"]!r}'
    for name in {link for page in PAGES.glob('*.html') for link in re.findall(r'https://github\.com/[^"\s<]+', page.read_text())} - {WORDS['source']}:
        yield f'a page links to {name}, and the source is at {WORDS["source"]}'
    if there := {file.stem for file in PAGES.glob('*.html')} ^ set(WORDS['page']): yield f'words.toml and site/pages differ in {there}'
    with tempfile.TemporaryDirectory() as folder:
        site = pack.Site(Path(folder), snacc, compiler)
        site.words(messages(compiler))
        for page in site.pages:
            for fault in head.faults((site.to / f'{page.path}.html').read_text(), page.lost): yield f'{page.path} {fault}'
        for what in ('title', 'address'):
            for value, times in collections.Counter(getattr(page, what) for page in site.pages).items():
                if times > 1: yield f'{times} pages have the {what} {value!r}'


def controls():
    """Shows that a page is refused for each thing that it lacks, says twice or may not do."""
    for page in (head.ours()['index'], head.ours()['404']):
        tags = {'lang': '<html lang="en">'} | dict(page.tags())
        whole = '\n'.join(tags.values())
        if found := list(head.faults(whole, page.lost)): yield f'a page with everything is refused: {found}'
        for name, tag in tags.items():
            if (found := list(head.faults(whole.replace(tag, ''), page.lost))) != [f'lacks {name}']: yield f'a page without {name} is not refused for that, but for {found}'
            if (found := list(head.faults(whole + tag, page.lost))) != [f'says {name} twice']: yield f'a page with two of {name} is not refused for that, but for {found}'
        for bad in ('<p style="color: red">', '<style>p { color: red }</style>', '<script>alert(1)</script>', '<p onclick="go()">', '<script src="https://example.org/a.js"></script>', '<img src="//example.org/a.png">'):
            if not any('the policy refuses' in fault for fault in head.faults(whole + bad, page.lost)): yield f'a page with {bad} is not refused'


if __name__ == '__main__':
    snacc, compiler = pack.told()
    bad = [*controls(), *words(snacc, compiler), *claims(snacc, compiler)]
    print('\n\n'.join(bad) or 'the website is right')
    sys.exit(bool(bad))
