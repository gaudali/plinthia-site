#!/usr/bin/env python3
"""Assemble the site from src/ into plain HTML folders.

    python3 build.py                 write the pages (commit the result; Netlify needs no build)
    python3 build.py --preview DIR   write one self-contained page with hash links, for reviews

Each src/*.html file is: title, description, then the page. '<!--main-->' splits the
dark (or, in Architecture, white) opening from the rest.
"""
import html, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = 'https://plinthiastudio.com'
NAV = [('Services', '/services/'), ('Work', '/work/'), ('How we work', '/how-we-work/'), ('About', '/about/'), ('Contact', '/contact/')]
ARCH = [('Buildings', '/architecture/buildings/'), ('Furniture', '/architecture/furniture/'), ('Start a project', '/architecture/#start'), ('Shop drawings', '/')]
PAGES = {'home': '/', 'services': '/services/', 'work': '/work/', 'how-we-work': '/how-we-work/', 'about': '/about/', 'contact': '/contact/',
         'architecture': '/architecture/', 'buildings': '/architecture/buildings/', 'furniture': '/architecture/furniture/'}

# slug, sheet, name, type, summary, views on the sheet
WORK = [
    ('kitchen-pantry', 'w01', 'Kitchen and pantry', 'Kitchens', 'A full kitchen with a pantry and a coffee station, drawn wall by wall on one sheet.', ['Kitchen plan', 'Seven elevations', 'Flat panel and slab door detail']),
    ('library', 'w06', 'Library', 'Libraries and built-ins', 'A room lined with staggered open shelving, with 3D views beside the elevations so the designer can read the pattern.', ['Library plan', 'Four elevations', 'Two 3D views']),
    ('curved-bench', 'w14', 'Curved upholstered bench', 'Furniture', 'A veneered bench with a continuous curve from seat to arm. The section shows the framing that holds the bend.', ['Bench plan', 'Front and side elevations', 'Two sections', '3D views']),
    ('walk-in-closet', 'w07', 'Walk-in closet', 'Closets', 'Hanging, drawers and shoe shelves around the room. The shelf edges get their own details at 3 inches to the foot.', ['Closet plan', 'Four elevations', 'Section', 'Shelf and edge details']),
    ('murphy-bed', 'w13', 'Murphy bed and cabinets', 'Furniture', 'A queen wall bed between storage towers, with the lift hardware located on the cabinet side.', ['Wall bed plan', 'Elevation', 'Two sections', 'Hardware detail', '3D view']),
    ('family-kitchen', 'w03', 'Family kitchen', 'Kitchens', 'Four kitchen walls and an island drawn from every side, with typical door and drawer construction.', ['Kitchen plan', 'Four kitchen elevations', 'Four island elevations', 'Door and drawer detail']),
    ('vanity-wood-wall', 'w08', 'Vanity and wood-clad wall', 'Bathrooms', 'A vanity set into a wood-clad wall, with integrated lighting and a stone top resolved in section.', ['Bathroom plan', 'Elevation', 'Section']),
    ('stone-steel-table', 'w12', 'Stone and steel table', 'Furniture', 'A 67-inch stone top on steel pipe legs, with the plates and welds drawn for the metal shop.', ['Table plan', 'Front and side elevations', 'Section', '3D views']),
    ('trestle-table', 'w15', 'Oval trestle table', 'Furniture', 'An oval dining table in plain cut white oak, with a stretcher that passes through the trestles.', ['Table plan', 'Front and side elevations', 'Section and detail', '3D views']),
    ('shaped-leg-table', 'w16', 'Table with shaped legs', 'Furniture', 'A 38-inch square table whose legs flow into the apron, with sections cut along the leg to give the shape.', ['Top and bottom views', 'Elevation and section', 'Apron detail', 'Three leg sections', '3D views']),
    ('under-stair-bookcase', 'w17', 'Under-stair bookcase', 'Libraries and built-ins', 'A painted bookcase and storage wall that follows the slope of the stairs.', ['Bookcase plan', 'Elevation', 'Section']),
    ('kitchen-mudroom', 'w02', 'Kitchen and mudroom', 'Kitchens', 'Two connected rooms on one sheet, with an island section and 3D renders for the client’s approval.', ['Kitchen and mudroom plans', 'Five elevations', 'Island section', '3D renders']),
    ('tv-bar', 'w11', 'TV and bar unit', 'Libraries and built-ins', 'A 175-inch wall with floating shelves, base cabinets and a wet bar in white oak and stone.', ['Front elevation', 'Three sections', 'Backsplash detail']),
    ('fireplace', 'w10', 'Fireplace built-ins', 'Libraries and built-ins', 'Shelving and cabinets on both sides of a fireplace, with LED strips set into the shelves.', ['Plan', 'Elevation', 'Section']),
    ('his-hers-vanities', 'w09', 'His and hers vanities', 'Bathrooms', 'A pair of wall-hung vanities on angle brackets, with drawers cut around the plumbing.', ['Two plans', 'Two elevations', 'Two sections']),
    ('kitchen-elevations', 'w04', 'Kitchen elevations', 'Kitchens', 'Three elevations with lighting, pull-outs and hardware called out where they are installed.', ['Three elevations', 'Lighting and hardware notes']),
]
DIALOG = '<dialog id="box" aria-label="Full sheet"><div><p id="cap"></p><button id="close">Close</button></div><div id="pan" style="padding:0;display:block"><img alt=""></div></dialog>'


def sheets(n):
    return ''.join(f'<a href="/work/{s}/" data-t="{t}"><img src="/img/{i}-t.webp" loading="lazy" alt="{name} shop drawing"><span>{name}</span></a>' for s, i, name, t, *_ in WORK[:n])


def project(k):
    s, i, name, t, text, views = WORK[k]
    n = WORK[(k + 1) % len(WORK)]
    return (f'{name} shop drawings | plinthia\n{text}\n<div class="lead"><h1>{name}</h1><p>{text}</p></div>\n<!--main-->\n<section class="band"><div class="in">'
            f'<button class="sheet" data-full="/img/{i}.webp" data-title="{name}" aria-label="Zoom into the sheet"><img src="/img/{i}.webp" alt="{name}: full shop drawing sheet"></button>'
            f'<div class="proj"><h2>On this sheet</h2><ul>{"".join(f"<li>{v}</li>" for v in views)}</ul></div>'
            f'<div class="nextp"><a href="/work/">All work</a><a href="/work/{n[0]}/">Next: {n[2]}</a></div></div></section>\n'
            '<section class="band dark"><div class="in end"><h2>Have something like this to draw?</h2><a class="btn" href="/contact/">Request a quote</a></div></section>\n')


def body(url, text):
    text = re.sub(r'<!--sheets:(\d+)-->', lambda m: sheets(int(m[1])), text)
    top, main = text.split('<!--main-->')
    arch = url.startswith('/architecture/')
    links = ''.join(f'<a href="{u}"{" aria-current=page" if u == url or (u == "/work/" and url.startswith(u)) else ""}>{n}</a>' for n, u in (ARCH if arch else NAV))
    logo = f'<a href="{"/architecture/" if arch else "/"}" aria-label="plinthia, home"><img src="/brand/plinthia-logo-{"light" if arch else "dark"}-bg.svg" alt="plinthia"></a>'
    bar = f'<div class="top">{logo}<nav aria-label="Main">{links}</nav></div>'
    head = f'<header class="hero dark">{bar}{top}</header>' if url == '/' else f'<header class="{"arch" if arch else "dark"}"><div class="bar">{bar}</div>{top}</header>'
    foot = ('<p>© 2027 Julio C. Moreno</p>' if arch else
            '<p>© 2027 plinthia</p><p><a href="/architecture/">Architecture</a></p>')
    return f'{head}\n<main>{main.strip()}</main>\n<footer><div class="in">{foot}</div></footer>\n'


HEAD = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
{meta}<meta name="theme-color" content="#1E3B33">
<link rel="icon" href="{r}favicon.ico" sizes="any"><link rel="apple-touch-icon" href="{r}apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{r}site.css">
</head>
<body>
'''


def pages():
    for name, url in PAGES.items():
        with open(f'{HERE}/src/{name}.html') as f:
            yield name, url, f.read()
    for k, w in enumerate(WORK):
        yield w[0], f'/work/{w[0]}/', project(k)


def build():
    for _, url, raw in pages():
        title, desc, text = raw.split('\n', 2)
        meta = (f'<meta name="description" content="{html.escape(desc)}">\n<link rel="canonical" href="{SITE}{url}">\n'
                f'<meta property="og:type" content="website">\n<meta property="og:url" content="{SITE}{url}">\n<meta property="og:title" content="{html.escape(title)}">\n'
                f'<meta property="og:description" content="{html.escape(desc)}">\n<meta property="og:image" content="{SITE}/img/w01.webp">\n')
        os.makedirs(HERE + url, exist_ok=True)
        with open(f'{HERE}{url}index.html', 'w') as f:
            f.write(HEAD.format(title=title, meta=meta, r='/') + body(url, text) + (DIALOG if 'class="sheet"' in text else '') + '\n<script src="/site.js"></script>\n</body></html>\n')


def preview(out):
    slug = {url: name for name, url, _ in pages()}
    views = []
    for name, url, raw in pages():
        t = body(url, raw.split('\n', 2)[2])
        t = re.sub(r'href="(/[^"]*)"', lambda m: f'href="#{m[1].split("#")[1] if "#" in m[1] else slug[m[1]]}"', t).replace('="/img/', '="img/').replace('="/brand/', '="brand/')
        views.append(f'<div data-page="{name}"{"" if url == "/" else " hidden"}>{t}</div>')
    meta = ('<meta name="claude:search" content="Website preview for a studio that drafts shop drawings for cabinet shops, millwork companies and drafting firms, with a separate architecture and furniture section. '
            'Visitors move between pages, inspect real sheets, filter work samples and fill in a quote form. Deep green and white, led by line drawings.">\n')
    router = '''<script>
{const P=[...document.querySelectorAll('[data-page]')];const route=()=>{const h=location.hash.slice(1),t=h&&document.getElementById(h),p=P.find(x=>x.dataset.page===h)||(t&&t.closest('[data-page]'))||P[0];
P.forEach(x=>x.hidden=x!==p);if(t&&p.dataset.page!==h)t.scrollIntoView({behavior:'instant'});else scrollTo({top:0,behavior:'instant'})};addEventListener('hashchange',route);route()}
</script>'''
    with open(f'{out}/index.html', 'w') as f:
        f.write(HEAD.format(title='plinthia website', meta=meta, r='') + '\n'.join(views) + DIALOG + '\n<script src="site.js"></script>\n' + router + '\n</body></html>\n')


if __name__ == '__main__':
    preview(sys.argv[2]) if sys.argv[1:2] == ['--preview'] else build()
