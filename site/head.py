"""What a page says of itself to browsers, search engines and previews. The words are those of `words.toml`."""
import html, json, re, struct, tomllib
from dataclasses import dataclass
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).parents[1]
MADE = ROOT / 'made'
WORDS = tomllib.loads((ROOT / 'words.toml').read_text())
COLOURS = json.loads((ROOT / 'brand/palettes.json').read_text())['midnight']
LONGEST = 200  # letters of a description, of which most searches show fewer
ICONS = {
    'icon': '<link rel="icon" href="/made/web/favicon.ico" sizes="32x32">',
    'icon svg': '<link rel="icon" href="/made/web/favicon.svg" type="image/svg+xml">',
    'touch icon': '<link rel="apple-touch-icon" href="/made/web/touch.png">',
    'manifest': '<link rel="manifest" href="/made/web/site.webmanifest">',
}
PREVIEW = {'og:type', 'og:url', 'og:site_name', 'og:title', 'og:description', 'og:image', 'og:image:type', 'og:image:width', 'og:image:height', 'og:image:alt', 'twitter:card'}
FOUND = {'canonical', 'json-ld'} | PREVIEW
# What each page needs, and what one needs that nobody shall find.
NEEDED = {'lang', 'title', 'description', 'theme-color light', 'theme-color dark', *ICONS} | FOUND
LOST = NEEDED - FOUND | {'robots'}


def size(png):
    """The width and the height of a PNG, which stand behind its first 16 bytes."""
    return struct.unpack('>II', png.read_bytes()[16:24])


@dataclass(frozen=True)
class Page:
    path: str  # on the site, with neither a slash in front nor `.html`
    title: str
    about: str
    lost: bool = False

    @property
    def address(self):
        """Where it is without being sent on: the host leaves out `.html` and `index`."""
        return f'{WORDS["address"]}/{re.sub(r"(^|/)index$", r"\1", self.path)}'

    @property
    def is_front(self):
        return self.path == 'index'

    def tags(self):
        """Each thing that it says, by its name in `NEEDED`."""
        site = WORDS['name']
        text = lambda value: html.escape(str(value))
        yield 'title', f'<title>{text(self.title if site in self.title else f"{self.title}, {site}")}</title>'
        yield 'description', f'<meta name="description" content="{text(self.about)}">'
        for when, role in (('light', 'paper'), ('dark', 'ink')):
            yield f'theme-color {when}', f'<meta name="theme-color" media="(prefers-color-scheme: {when})" content="{COLOURS[role]["hex"]}">'
        yield from ICONS.items()
        if self.lost:
            yield 'robots', '<meta name="robots" content="noindex">'
            return
        yield 'canonical', f'<link rel="canonical" href="{self.address}">'
        card = MADE / WORDS['card']['file']
        wide, high = size(card)
        for name, value in {
            'og:type': 'website' if self.is_front else 'article', 'og:url': self.address, 'og:site_name': site, 'og:title': self.title, 'og:description': self.about,
            'og:image': f'{WORDS["address"]}/made/{WORDS["card"]["file"]}', 'og:image:type': 'image/png', 'og:image:width': wide, 'og:image:height': high, 'og:image:alt': WORDS['card']['alt'],
        }.items():
            yield name, f'<meta property="{name}" content="{text(value)}">'
        yield 'twitter:card', '<meta name="twitter:card" content="summary_large_image">'
        # Nothing in a script ends it but its end tag.
        yield 'json-ld', f'<script type="application/ld+json">{json.dumps(self.facts(), ensure_ascii=False).replace("</", "<\\/")}</script>'

    def facts(self):
        """The page in the terms of schema.org. A search takes the name of a site from its `WebSite`."""
        home = f'{WORDS["address"]}/'
        site = {'@type': 'WebSite', '@id': f'{home}#site', 'name': WORDS['name'], 'url': home}
        if not self.is_front:
            return {'@context': 'https://schema.org', '@type': 'WebPage', 'name': self.title, 'description': self.about, 'url': self.address, 'inLanguage': 'en', 'isPartOf': site}
        language = {'@type': 'ComputerLanguage', '@id': f'{home}#language', 'name': WORDS['name'], 'description': WORDS['line'], 'url': home, 'sameAs': WORDS['source']}
        code = {
            '@type': 'SoftwareSourceCode', 'name': WORDS['name'], 'description': WORDS['about'], 'url': home, 'codeRepository': WORDS['source'], 'license': WORDS['license'],
            'image': f'{WORDS["address"]}/made/{WORDS["card"]["file"]}', 'programmingLanguage': {'@id': language['@id']},
        }
        return {'@context': 'https://schema.org', '@graph': [site | {'description': WORDS['about'], 'inLanguage': 'en'}, language, code]}

    def head(self):
        return '\n'.join(tag for _, tag in self.tags())


def ours():
    """The pages of `site/pages`."""
    return {name: Page(name, **{'about': WORDS['about']} | words) for name, words in WORDS['page'].items()}


def manual(path, name, text):
    """A page of the manual, whose own words are few."""
    place = max((place for place in WORDS['manual'] if path.startswith(place['under'])), key=lambda place: len(place['under']))
    words = {'name': name, 'text': text or f'{name}.'}
    return Page(f'manual/{path}', place['title'].format(**words), short(place['about'].format(**words)))


def short(text):
    """As many of its sentences as fit, or as much of the first."""
    text = re.sub(r':$', '.', ' '.join(text.split()))
    if len(text) <= LONGEST: return text
    ends = [found.start() + 1 for found in re.finditer(r'\. (?=[A-Z])', text[:LONGEST + 2])]
    return text[:ends[-1]] if ends else text[:LONGEST].rsplit(' ', 1)[0].rstrip(',;:') + ' ..'


class Seen(HTMLParser):
    """What a page says of itself, how it begins, and what the policy in `_headers` would refuse."""

    def __init__(self, text):
        super().__init__()
        self.said, self.refused, self.name, self.text = [], [], '', ''
        self.inside, self.kept = None, ''
        self.feed(text)
        self.close()

    def handle_starttag(self, tag, attributes):
        it = dict(attributes)
        if tag == 'html' and it.get('lang'): self.say('lang', it['lang'])
        elif tag == 'meta' and it.get('content'):
            media = re.search(r'light|dark', it.get('media', ''))
            self.say(' '.join(filter(None, (it.get('name') or it.get('property'), media and media[0]))), it['content'])
        elif tag == 'link' and it.get('href'):
            name = {'apple-touch-icon': 'touch icon'}.get(it['rel'], it['rel'])
            self.say(name + (' svg' if it.get('type') == 'image/svg+xml' else ''), it['href'])
        elif tag == 'main': self.inside = 'main'
        if tag in ('title', 'script') or (self.inside and (tag == 'h1' and not self.name or tag == 'p' and not self.text)): self.inside, self.kept = tag, ''
        if tag == 'script' and 'src' not in it:
            if it.get('type') == 'application/ld+json': self.inside = 'json-ld'
            else: self.refused.append('a script within the page')
        if tag == 'style': self.refused.append('a style within the page')
        self.refused += [f'{name}="{value}"' for name, value in attributes if name == 'style' or name.startswith('on')]
        if tag in ('script', 'img', 'source', 'iframe') or it.get('rel') in ('stylesheet', 'preload'):
            self.refused += [value for name, value in attributes if name in ('src', 'srcset', 'href') and re.match(r'(https?:)?//|data:', value)]

    def handle_data(self, data):
        self.kept += data

    def handle_endtag(self, tag):
        done, kept = self.inside, ' '.join(self.kept.split())
        if tag == 'title' and done == 'title': self.say('title', kept)
        elif tag == 'script' and done == 'json-ld': self.say('json-ld', kept)
        elif tag == 'h1' and done == 'h1': self.name = kept
        elif tag == 'p' and done == 'p': self.text = kept
        else: return
        self.inside = 'main' if tag in ('h1', 'p') else None

    def say(self, name, value):
        if value: self.said.append((name, value))


def faults(text, lost=False):
    """What a page lacks, says twice, or may not do."""
    seen = Seen(text)
    names = [name for name, _ in seen.said]
    needed = LOST if lost else NEEDED
    yield from (f'lacks {name}' for name in sorted(needed - set(names)))
    yield from (f'says {name} twice' for name in sorted(needed) if names.count(name) > 1)
    yield from (f'has what the policy refuses: {what}' for what in seen.refused)
    if facts := dict(seen.said).get('json-ld'): json.loads(facts)
