"""Colours the code in a page. Programs get theirs from the grammar and the queries that editors use (`editors/tree-sitter` of a checkout of snacc), which needs the `tree-sitter` tool."""
import html, os, re, shutil, subprocess, tempfile
from pathlib import Path

# The captures of `highlights.scm` that have a colour, by how they begin. The others have that of the text.
CLASSES = {'keyword': 'word', 'string': 'text', 'constant': 'text', 'type': 'type', 'constructor': 'type', 'comment': 'note'}
CAPTURE = re.compile(r'pattern: *(\d+), capture: \d+ - ([\w.]+), start: \((\d+), (\d+)\), end: \((\d+), (\d+)\)')
BOX = re.compile(r'(<pre class="(listing|message|code)\b[^>]*>)(.*?)(</pre>)', re.S)


def captures(source, snacc):
    """What the queries say about the program: the number of the pattern, the capture, and its first and last place."""
    with tempfile.TemporaryDirectory() as folder:
        at, library, program = Path(folder) / 'grammar', Path(folder) / 'snacc.so', Path(folder) / 'main.sn'
        shutil.copytree(snacc / 'editors/tree-sitter', at)
        program.write_text(source)
        subprocess.run(['tree-sitter', 'generate', '--js-runtime', 'native'], cwd=at, check=True)
        subprocess.run(['tree-sitter', 'build', '--output', library, '.'], cwd=at, check=True)
        said = subprocess.run(['tree-sitter', 'query', '--captures', '--lib-path', library, '--lang-name', 'snacc', at / 'queries/highlights.scm', program],
                              env=os.environ | {'NO_COLOR': '1'}, check=True, capture_output=True, text=True).stdout
    for pattern, name, *place in CAPTURE.findall(said):
        yield int(pattern), name, *map(int, place)


def program(source, snacc):
    """The colour of each letter in each line of a program."""
    lines = source.split('\n')
    if not source.isascii(): raise SystemExit('tree-sitter counts bytes, and this program has letters of several')
    colours = [[None] * len(line) for line in lines]
    # Of two patterns that fit, the last one counts.
    for _, name, row, start, last, end in sorted(captures(source, snacc)):
        kind = next((kind for begin, kind in CLASSES.items() if name.startswith(begin)), None)
        for line in range(row, last + 1):
            for i in range(start if line == row else 0, end if line == last else len(lines[line])): colours[line][i] = kind and f'code-{kind}'
    return colours


def spread(line, *parts):
    """The class of each letter in a line, from what a pattern found in it: pairs of a match and a colour."""
    colours = [None] * len(line)
    for (start, end), kind in parts: colours[start:end] = [kind and f'code-{kind}'] * (end - start)
    return colours


ANSI = re.compile(r'\x1b\[(\d+)m|\x1b\]8;;[^\x1b]*\x1b\\\\')
# What the colours of the compiler are on the page, which has three and a quiet one.
TERMINAL = {'31': 'word', '35': 'word', '32': 'text', '33': 'text', '34': 'note', '36': 'type', '39': None}


def message(compiler, source):
    """What the compiler says about a program in a terminal, and the colour of each letter in each line. What it underlines has another one."""
    with tempfile.TemporaryDirectory() as folder:
        (Path(folder) / 'main.sn').write_text(source + '\n')
        said = subprocess.run([compiler, 'build', 'main.sn', '--color', 'always'], cwd=folder, env=os.environ | {'COLUMNS': '64'}, capture_output=True, text=True, timeout=10).stderr.strip()
    text, colours, colour, quiet, under, i = '', [], None, False, False, 0
    for found in [*ANSI.finditer(said), None]:
        part = said[i:found.start() if found else len(said)]
        text += part
        colours += [(colour or ('note' if quiet else None), under)] * len(part)
        if not found: break
        i, code = found.end(), found[1]
        if code in TERMINAL: colour = TERMINAL[code]
        elif code in ('2', '22'): quiet = code == '2'
        elif code in ('4', '24'): under = code == '4'
    lines, at = [], 0
    for line in text.split('\n'):
        kept = line.rstrip()
        lines.append((kept, colours[at:at + len(kept)]))
        at += len(line) + 1
    return '\n'.join(line for line, _ in lines), [[' '.join(filter(None, (kind and f'code-{kind}', under and 'under'))) or None for kind, under in kinds] for _, kinds in lines]


def shell(lines):
    """Commands: what is run, its options, and paths."""
    for line in lines.split('\n'):
        words = [found.span() for found in re.finditer(r'\S+', line)]
        yield spread(line, *((at, 'word' if i == 0 else 'type' if line[at[0]] == '-' else 'text' if '/' in line[slice(*at)] else None) for i, at in enumerate(words)))


def paint(text, colours):
    """Each line as HTML."""
    colours = list(colours)
    if not any(map(any, colours)): raise SystemExit(f'nothing in this has a colour:\n{text}')
    for line, kinds in zip(text.split('\n'), colours, strict=True):
        made, i = '', 0
        while i < len(line):
            to = next((j for j in range(i, len(line)) if kinds[j] != kinds[i]), len(line))
            part = html.escape(line[i:to])
            made += f'<i class="{kinds[i]}">{part}</i>' if kinds[i] else part
            i = to
        yield made


def page(text, messages, snacc):
    """The page with all of its code in colours, those of the `messages` by what they say. There is a span for each line of a listing."""
    def box(found):
        begin, kind, inner, end = found.groups()
        if kind == 'listing':
            source = html.unescape(inner.removeprefix('<span>').removesuffix('</span>').replace('</span><span>', '\n'))
            return begin + ''.join(f'<span>{line}</span>' for line in paint(source, program(source, snacc))) + end
        source = html.unescape(inner)
        return begin + '\n'.join(paint(source, messages[source] if kind == 'message' else shell(source))) + end
    return BOX.sub(box, text)
