"""Draws the still pictures the DIY cabinet list shows: one closed and one open (-in) for every cabinet in every look.

Run it after changing draw.js, or after the catalog gets new cabinets or sizes:
    python make.py            only the pictures that are missing
    python make.py --all      every picture again (about 3 minutes)
Needs: pip install playwright pillow, Google Chrome, and three.min.js r128 beside this file (it's downloaded once).
Until a new cabinet has its picture, the page draws it on the spot, so nothing breaks.
"""
import base64, io, json, pathlib, re, sys, time, urllib.request as u
from multiprocessing import Pool
from PIL import Image
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
SITE = HERE.parent.parent
THREE = HERE / 'three.min.js'
LOOKS = [({1}, 'cnc'), ({2}, 'glen'), ({16}, 'amer'), ({5, 6, 7, 8, 9, 17}, 'aspen'), ({10}, 'vail')]   # door style ids


def rows(path):
    core = (SITE / 'Assets/dl-core.js').read_text()
    url, key = re.search(r"SUPABASE_URL = '([^']+)'", core)[1], re.search(r"SUPABASE_\w*KEY = '([^']+)'", core)[1]   # the public ones
    out = []
    while True:
        q = u.Request(f'{url}/rest/v1/{path}&limit=1000&offset={len(out)}', headers={'apikey': key, 'Authorization': 'Bearer ' + key})
        r = json.load(u.urlopen(q, timeout=30)); out += r
        if len(r) < 1000: return out


def jobs():
    slug = {f['id']: f['slug'] for f in rows('product_families?select=id,slug&order=id')}
    sold, five = {}, set()
    for o in rows('storefront_offers?select=product_id,door_style_id,upgrade_id&order=product_id,door_style_id,upgrade_id'):
        sold.setdefault(o['product_id'], set()).add(o['door_style_id'])
        if o['upgrade_id'] == 1 and o['door_style_id'] == 1: five.add(o['product_id'])
    for p in rows('products?select=id,mfg_sku,family_id,kind,description,width,height,depth,doors,drawers,pullout_shelves&is_active=eq.true&kind=eq.cabinet&order=id'):
        for ids, line in LOOKS:
            if sold.get(p['id'], set()) & ids:
                yield p, slug[p['family_id']], line, False
                if line == 'cnc' and p['id'] in five: yield p, slug[p['family_id']], line, True


def name(j, inside): return HERE / f"{j[2]}{'5' if j[3] else ''}" / f"{j[0]['id']}{'-in' if inside else ''}.webp"


def draw(todo):
    bad = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(channel='chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        g = b.new_page(); g.set_content('<body></body>'); g.add_script_tag(path=str(THREE)); g.add_script_tag(path=str(HERE.parent / 'draw.js'))
        for j in todo:
            for inside in (False, True):
                try:
                    d = g.evaluate('([p,s,l,f,i])=>DLDraw.picture(DLDraw.facts(p,s),l,f,i).toDataURL()', [*j, inside])
                    f = name(j, inside); f.parent.mkdir(exist_ok=True)
                    Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).save(f, 'WEBP', quality=68, alpha_quality=55, method=6)
                except Exception as e: bad.append(f"{j[0]['mfg_sku']} {j[2]}: {str(e)[:160]}")
        b.close()
    return bad


if __name__ == '__main__':
    if not THREE.exists(): THREE.write_bytes(u.urlopen('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', timeout=30).read())
    every = list(jobs()); todo = [j for j in every if '--all' in sys.argv or not (name(j, 0).exists() and name(j, 1).exists())]
    t = time.time(); print(len(every), 'looks,', len(todo), 'to draw', flush=True)
    if todo:
        with Pool(6) as P: bad = sum(P.map(draw, [todo[i::6] for i in range(6)]), [])
        print(round(time.time() - t), 'seconds,', len(bad), 'problems', *bad[:10], sep='\n')
