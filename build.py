#!/usr/bin/env python3
"""Assemble the site from src/ into public/, the folder that Netlify serves.

    python3 build.py                 write the pages (commit the result; Netlify needs no build)
    python3 build.py --preview DIR   write DIR/home and DIR/pages, two folders with relative links, for reviews

Each src/*.html file is: title, description, then the page. '<!--portfolio-->' inserts the portfolio.
"""
import html, os, re, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = f'{HERE}/public'
SITE = 'https://plinthiastudio.com'
NAV = [('Services', '/services/'), ('Portfolio', '/work/'), ('How we work', '/how-we-work/'), ('About', '/about/'), ('Contact', '/contact/')]
PAGES = {'home': '/', 'services': '/services/', 'work': '/work/', 'how-we-work': '/how-we-work/', 'about': '/about/', 'contact': '/contact/', '404': '/404.html'}

PORTFOLIO = '''<div id="kinds" role="group" aria-label="Type of work"></div>
  <div id="cards"></div>'''
VIEWER = '''<dialog id="view" aria-labelledby="vname">
  <div id="stage"><img id="sheet" alt="" draggable="false"><p id="wait">Loading sheet</p></div>
  <div id="info"><h2 id="vname"></h2><p id="vtext"></p><div id="tabs" role="group" aria-label="Sheets"></div></div>
  <div id="tools"><button type="button" data-z="1.5" aria-label="Zoom in">+</button><button type="button" data-z=".667" aria-label="Zoom out">&minus;</button><button type="button" data-z="0">Fit</button><button type="button" id="next">Next project</button><button type="button" id="shut">Close</button></div>
</dialog>
<script type="module" src="/js/portfolio.js"></script>
'''
HEAD = '''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
{meta}<meta name="theme-color" content="#10231d">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wdth,wght@75..100,400..600&display=swap">
<link rel="stylesheet" href="/site.css">
{extra}</head>
'''
HOME = '''<link rel="stylesheet" href="/home.css">
<script type="importmap">{"imports":{"three":"/js/vendor/three.module.js"}}</script>
'''


# The word takes the colour of the page, because the home header goes from light to dark.
with open(f'{HERE}/public/brand/plinthia-logo-light-bg.svg') as f:
    LOGO = f.read().strip().replace('<svg ', '<svg role="img" aria-label="plinthia, home" ', 1).replace('fill="#1E3B33"', 'fill="currentColor"')


def header(url):
    links = ''.join(f'<a href="{u}"{" aria-current=page" if u == url else ""}>{n}</a>' for n, u in NAV)
    return (f'<header class="site"><a class="logo" href="/">{LOGO}</a><nav aria-label="Main">{links}</nav>'
            f'<details class="menu"><summary>Menu</summary><nav aria-label="Main">{links}</nav></details></header>')


FOOT = '<footer><p>© 2027 plinthia</p><p><a href="mailto:julio@plinthiastudio.com">julio@plinthiastudio.com</a></p></footer>'


def pages():
    for name, url in PAGES.items():
        with open(f'{HERE}/src/{name}.html') as f:
            title, desc, text = f.read().split('\n', 2)
        yield name, url, title, desc, text


def page(name, url, title, desc, text, meta=None):
    if meta is None:
        meta = f'<meta name="description" content="{html.escape(desc)}">\n'
        meta += '<meta name="robots" content="noindex">\n' if name == '404' else (
            f'<link rel="canonical" href="{SITE}{url}">\n<meta property="og:type" content="website">\n<meta property="og:url" content="{SITE}{url}">\n'
            f'<meta property="og:title" content="{html.escape(title)}">\n<meta property="og:description" content="{html.escape(desc)}">\n'
            f'<meta property="og:image" content="{SITE}/img/share.jpg">\n<meta name="twitter:card" content="summary_large_image">\n')
    viewer = VIEWER if '<!--portfolio-->' in text else ''
    home = name == 'home'
    return (HEAD.format(title=title, meta=meta, extra=HOME if home else '') + f'<body class="{"home" if home else "page"}">\n{header(url)}\n'
            + text.replace('<!--portfolio-->', PORTFOLIO).strip() + f'\n{FOOT}\n{viewer}'
            + ('<script type="module" src="/js/app.js"></script>\n' if home else '') + '<script src="/js/site.js"></script>\n</body></html>\n')


def build():
    for p in pages():
        path = OUT + p[1] + ('' if p[1].endswith('.html') else 'index.html')
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'w') as f:
            f.write(page(*p))
    urls = ''.join(f'<url><loc>{SITE}{u}</loc></url>' for n, u in PAGES.items() if n != '404')
    with open(f'{OUT}/sitemap.xml', 'w') as f:
        f.write(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>\n')
    with open(f'{OUT}/robots.txt', 'w') as f:
        f.write(f'User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\n')


def preview(out, inner='#', home='#'):
    """The home page alone, and the other pages as one page with hash links. inner, home: where each one is hosted."""
    slug = {u: n for n, u in PAGES.items()}
    rel = lambda t: t.replace('="/', '="').replace('"three":"/', '"three":"./')
    search = '<meta name="claude:search" content="Website preview for a shop drawing studio: an immersive drawing that turns into a built cabinet, a portfolio with zoomable sheets, services, process and a quote form. White paper and deep green, led by line drawings.">\n'
    os.makedirs(f'{out}/home', exist_ok=True); os.makedirs(f'{out}/pages', exist_ok=True)
    views, all_ = [], {p[0]: p for p in pages()}
    t = page(*all_['home'], meta=search)
    t = re.sub(r'href="(/[\w-]*/?)"', lambda m: (f'href="{"#top" if m[1] == "/" else inner + "#" + slug[m[1]]}"' if m[1] != '/work/' else 'href="#portfolio"') if m[1] in slug else m[0], t)
    t = t.replace('href="/services/#', f'href="{inner}#')
    with open(f'{out}/home/index.html', 'w') as f:
        f.write(rel(t))
    for n in ('services', 'how-we-work', 'about', 'contact'):
        _, url, _, _, text = all_[n]
        views.append(f'<div data-page="{n}"{" hidden" if views else ""}>{header(url)}{text}{FOOT}</div>')
    t = '\n'.join(views)
    t = re.sub(r'href="(/[\w-]*/?)"', lambda m: f'href="{home}"' if m[1] == '/' else f'href="{home}#portfolio"' if m[1] == '/work/' else f'href="#{slug[m[1]]}"' if m[1] in slug else m[0], t)
    router = '''<script>
{const P=[...document.querySelectorAll('[data-page]')];const route=()=>{const h=location.hash.slice(1);const p=P.find(x=>x.dataset.page===h)||(h&&document.getElementById(h)?.closest('[data-page]'))||P[0];
P.forEach(x=>x.hidden=x!==p);if(h&&p.dataset.page!==h)document.getElementById(h).scrollIntoView();else scrollTo(0,0)};addEventListener('hashchange',route);route()}
</script>'''
    with open(f'{out}/pages/index.html', 'w') as f:
        f.write(rel(HEAD.format(title='plinthia website', meta=search, extra='') + f'<body class="page">{t}<script src="/js/site.js"></script>\n{router}</body></html>\n'))


if __name__ == '__main__':
    preview(*sys.argv[2:]) if sys.argv[1:2] == ['--preview'] else build()
