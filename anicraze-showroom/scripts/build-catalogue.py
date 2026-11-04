"""Build the static showroom catalogue. Originals are read-only and hash checked.

Usage: python scripts/build-catalogue.py SOURCE_DIRECTORY MASK_DIRECTORY
Generate optional local Apple Vision masks with extract-catalogue.swift first.
All enhancement/crop decisions are source-specific, recorded in annotations.
No network, ERP data, generated merchandise, or synthetic upscaling is used.
"""
from pathlib import Path
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageOps, ImageEnhance, ImageFilter, ImageChops, ImageMath, ImageDraw
import hashlib
import json
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
SOURCE, MASKS = (Path(p).resolve() for p in sys.argv[1:3])
rows = json.loads((ROOT / 'docs/asset-inventory.json').read_text())
annotations = json.loads((ROOT / 'scripts/catalogue-annotations.json').read_text())
by_index = {r['index']: r for r in rows}
notes = {r['sourceIndex']: r for r in annotations}
heroes = json.loads((ROOT / 'src/data/products.json').read_text())
hero_ids = {h['sourceIndex']: h['id'] for h in heroes}
PHOTO = {3, 4, 5, 12, 18, 30, 36, 39, 51, 52, 53, 58}
generated = set()
workers = ThreadPoolExecutor(max_workers=4)
pending = []

def verify_originals():
    assert len(rows) == 64 and len(notes) == 64
    actual = [p for p in SOURCE.iterdir() if p.is_file() and p.suffix.lower() in {'.jpg', '.jpeg', '.png', '.webp'}]
    assert len(actual) == len(rows), 'Source set changed; review before rebuilding'
    for row in rows:
        assert hashlib.sha256((SOURCE / row['file']).read_bytes()).hexdigest() == row['sha256'], f"Original changed: {row['index']}"

def refine_edges(image):
    """Neutralize contaminated semitransparent fringe using nearby opaque RGB.

    Never erode silhouettes: thin hair/swords with no opaque neighbour retain
    their original RGB. Only boundary RGB changes; silhouette alpha stays put.
    """
    image = image.convert('RGBA')
    alpha = image.getchannel('A').point(lambda a: 0 if a < 5 else 255 if a > 251 else a)
    core = alpha.point(lambda a: 255 if a >= 245 else 0)
    support = core.filter(ImageFilter.GaussianBlur(1.7))
    boundary = alpha.point(lambda a: 160 if 18 <= a <= 235 else 0)
    boundary = ImageChops.multiply(boundary, support.point(lambda a: 255 if a > 35 else 0))
    channels = []
    for channel in image.convert('RGB').split():
        weighted = ImageChops.multiply(channel, core).filter(ImageFilter.GaussianBlur(1.7))
        corrected = ImageMath.lambda_eval(lambda args: args['w'] * 255 / (args['s'] + 1), w=weighted.convert('F'), s=support.convert('F')).convert('L')
        channels.append(Image.composite(corrected, channel, boundary))
    return Image.merge('RGBA', (*channels, alpha))

def enhance(image, annotation):
    alpha = image.getchannel('A') if image.mode == 'RGBA' else None
    image = image.convert('RGB')
    tuning = annotation['enhancement']
    image = ImageEnhance.Brightness(image).enhance(tuning['brightness'])
    image = ImageEnhance.Contrast(image).enhance(tuning['contrast'])
    image = ImageEnhance.Color(image).enhance(tuning['saturation'])
    # Source29 alone has a reviewed warm cast. This deliberately tiny relative
    # channel adjustment is not a claim of calibrated colour-temperature repair.
    shift = max(-.02, min(.02, tuning['temperatureKelvinShift']/20000))
    if shift:
        red, green, blue = image.split()
        image = Image.merge('RGB', (red.point(lambda v: round(v*(1+shift))), green, blue.point(lambda v: round(v*(1-shift)))))
    image = image.filter(ImageFilter.UnsharpMask(radius=tuning['sharpenSigma'], percent=45, threshold=4))
    if alpha is not None:
        image.putalpha(alpha)
    return image

def trim_mask(image):
    box = image.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    assert box, 'Empty mask'
    # Do not trim the fine antialiasing or touch the native subject geometry.
    box = (max(0, box[0]-2), max(0, box[1]-2), min(image.width, box[2]+2), min(image.height, box[3]+2))
    return image.crop(box)

def masked(index):
    return trim_mask(refine_edges(Image.open(MASKS / f'{index:02d}.png')))

def photograph(index):
    annotation = notes[index]
    image = ImageOps.exif_transpose(Image.open(SOURCE / by_index[index]['file'])).convert('RGB')
    x0, y0, x1, y1 = annotation['cropSuggestion']
    # Add a safety rim to hand-reviewed suggestions; never force a square crop.
    pad = 0.025
    box = (int(max(0, x0-pad)*image.width), int(max(0, y0-pad)*image.height), int(min(1, x1+pad)*image.width), int(min(1, y1+pad)*image.height))
    return image.crop(box)

def hero_image(index):
    if index == 18:
        # Restricted manual matte restores the genuine black base omitted by
        # automatic segmentation. RGB remains the supplied photograph's RGB.
        image = Image.open(MASKS / '18-full.png').convert('RGBA')
        original = Image.open(SOURCE / by_index[index]['file']).convert('RGBA')
        base = Image.new('L', image.size)
        ImageDraw.Draw(base).polygon([(239,916),(259,884),(299,856),(353,838),(411,824),(475,824),(532,837),(573,858),(592,881),(596,910),(580,938),(546,962),(502,982),(454,997),(400,1005),(349,1001),(298,989),(264,969),(244,948)], fill=255)
        base = base.filter(ImageFilter.GaussianBlur(.55))
        restored = Image.composite(original, image, base)
        restored.putalpha(ImageChops.lighter(image.getchannel('A'), base))
        return trim_mask(refine_edges(restored))
    image = Image.open(MASKS / f'{index:02d}.png').convert('RGBA')
    if index == 30:
        # Trace only the real base perimeter; remove the white tabletop outside.
        matte = Image.new('L', image.size)
        ImageDraw.Draw(matte).polygon([(0,0),(1275,0),(1275,900),(916,900),(925,920),(955,932),(1003,954),(1043,980),(1072,1012),(1095,1045),(1106,1076),(1094,1100),(1063,1122),(1010,1141),(949,1154),(875,1165),(782,1172),(687,1176),(579,1173),(474,1164),(379,1154),(300,1141),(243,1123),(201,1102),(176,1085),(169,1065),(177,1028),(197,995),(222,967),(254,947),(290,933),(344,921),(399,914),(440,907),(440,900),(0,900)], fill=255)
        image.putalpha(ImageChops.multiply(image.getchannel('A'), matte.filter(ImageFilter.GaussianBlur(.45))))
    if index == 39:
        # Hero focuses on main sculpture. Catalogue retains the extra head.
        matte = Image.new('L', image.size, 255)
        ImageDraw.Draw(matte).polygon([(730,800),(913,800),(913,926),(660,926),(705,843)], fill=0)
        image.putalpha(ImageChops.multiply(image.getchannel('A'), matte))
    return trim_mask(refine_edges(image))

def export(image, slug, folder='catalogue'):
    # Largest export never exceeds the native cropped/masked pixel dimensions.
    native = max(image.size)
    sizes = sorted({min(edge, native) for edge in (360, 760, 1280)})
    digest = hashlib.sha256(image.tobytes()).hexdigest()[:10]
    variants = []
    target = ROOT / 'public' / folder
    target.mkdir(exist_ok=True, parents=True)
    for edge in sizes:
        scaled = image.copy()
        scaled.thumbnail((edge, edge), Image.Resampling.LANCZOS)
        filename = f'{slug}-{digest}-{scaled.width}w.webp'
        path = target / filename
        cached = False
        if path.exists():
            try:
                with Image.open(path) as existing:
                    existing.verify()
                    cached = existing.size == scaled.size
            except (OSError, ValueError):
                pass
        if not cached:
            pending.append(workers.submit(scaled.save, path, 'WEBP', quality=85, method=6, exact=True))
        generated.add(path)
        assert scaled.width <= image.width and scaled.height <= image.height
        variants.append({'src':f'/{folder}/{filename}', 'width':scaled.width, 'height':scaled.height})
    return variants

verify_originals()
products, source_map = [], []
product_by_source = {}
for row in rows:
    index = row['index']
    annotation = notes[index]
    duplicate = annotation['duplicateOf']
    if duplicate is not None:
        assert by_index[duplicate]['sha256'] == row['sha256'], 'Only exact duplicates may be excluded'
        continue
    slug = hero_ids.get(index) or re.sub(r'[^a-z0-9]+', '-', annotation['name'].lower()).strip('-')
    assert slug not in {p['slug'] for p in products}
    image = photograph(index) if index in PHOTO else masked(index)
    image = enhance(image, annotation)
    variants = export(image, slug)
    retouch = annotation['manualRetouchRecommended'] or index in PHOTO
    quality = 'source-limited / photo retained' if index in PHOTO else 'reviewed cutout / source-limited detail' if retouch else 'reviewed cutout'
    data = {'sourceIndex':index, 'sourceFilename':row['file'], 'src':variants[-1]['src'], 'thumbnail':variants[0]['src'], 'card':variants[min(1,len(variants)-1)]['src'], 'detail':variants[-1]['src'], 'width':image.width, 'height':image.height, 'aspectRatio':round(image.width/image.height,6), 'isolation':'photo-retained' if index in PHOTO else 'clean', 'variants':variants, 'alt':annotation['name']+' — supplied '+annotation['category'].lower()+' photograph', 'qualityStatus':quality, 'manualRetouchRecommended':retouch}
    product = {'id':slug, 'slug':slug, 'name':annotation['name'], 'franchise':annotation['franchise'], 'category':annotation['category'], 'identityStatus':annotation['identityStatus'], 'qualityStatus':quality, 'manualRetouchRecommended':retouch, 'images':[data], 'aspectRatio':data['aspectRatio']}
    if index in hero_ids:
        product['heroId'] = hero_ids[index]
    if index in {12,28,49,50,52,55,58}:
        product['description'] = 'Explore this supplied collection photograph. Ask us to confirm individual pieces, included accessories, and current availability; display props and the number of items pictured are not a package or stock promise.'
    products.append(product)
    product_by_source[index] = product

for row in rows:
    annotation = notes[row['index']]
    primary = annotation['duplicateOf'] or row['index']
    product = product_by_source[primary]
    source_map.append({'sourceIndex':row['index'], 'sourceFilename':row['file'], 'sha256':row['sha256'], 'websiteProductId':product['id'], 'duplicateOf':annotation['duplicateOf'], 'status':'duplicate' if annotation['duplicateOf'] else 'included', 'name':product['name'], 'franchise':product['franchise'], 'category':product['category'], 'slug':product['slug'], 'aspectRatio':product['aspectRatio'], 'displayImage':product['images'][0]['card'], 'optimizedImage':product['images'][0]['detail'], 'thumbnail':product['images'][0]['thumbnail'], 'qualityStatus':product['qualityStatus'], 'isolation':product['images'][0]['isolation'], 'manualRetouchRecommended':product['manualRetouchRecommended'], 'identityStatus':product['identityStatus']})

for hero in heroes:
    index = hero['sourceIndex']
    if index not in {5,18,30,39}:
        data = product_by_source[index]['images'][0]
        variants = data['variants']
        width, height = data['width'], data['height']
    else:
        image = enhance(hero_image(index), notes[index])
        variants = export(image, hero['id'], 'hero')
        width, height = image.size
    hero.update({'image':variants[-1]['src'], 'small':variants[min(1,len(variants)-1)]['src'], 'variants':variants, 'width':width, 'height':height})
    # The narrow Goku hero is an editorial figure-only view, not a product
    # completeness claim. Its full catalogue photo keeps the transparent stand.
    if index == 5:
        hero['presentationNote'] = 'Figure-only cinematic view; transparent support/base preserved in full catalogue photograph. Manual transparent-plastic matte recommended.'

manifest = {'version':1, 'sourceCount':64, 'products':products, 'sources':source_map}
(ROOT / 'src/data/catalogue.json').write_text(json.dumps(manifest, indent=2, ensure_ascii=False)+'\n')
(ROOT / 'src/data/products.json').write_text(json.dumps(heroes, indent=2, ensure_ascii=False)+'\n')
first = heroes[0]
index_path = ROOT / 'index.html'
html = index_path.read_text()
preload = f'<link rel="preload" as="image" href="{first["image"]}" imagesrcset="'+', '.join(f'{v["src"]} {v["width"]}w' for v in first['variants'])+'" imagesizes="(max-width: 700px) 75vw, 42vw" />'
html = re.sub(r'<link rel="preload" as="image"[^>]+/>', preload, html)
index_path.write_text(html)
static_routes = ['', 'products', 'categories', 'shops', 'about', 'contact', 'privacy']
routes = static_routes + ['products/'+p['slug'] for p in products]
(ROOT / 'public/sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'  <url><loc>https://anicraze.com/{route}</loc></url>\n' for route in routes)+'</urlset>\n')
for task in pending:
    task.result()
workers.shutdown()
verify_originals()
sizes = [(p.stat().st_size, str(p.relative_to(ROOT))) for p in generated]
original_unique_bytes = sum(row['bytes'] for row in rows if notes[row['index']]['duplicateOf'] is None)
largest_catalogue = sum((ROOT/'public'/p['images'][0]['detail'].lstrip('/')).stat().st_size for p in products)
metrics = {'sourceCount':64, 'uniqueCatalogueCount':len(products), 'duplicatesExcluded':64-len(products), 'uncertainIdentities':sum(p['identityStatus']=='uncertain' for p in products), 'manualRetouchRecommended':sum(p['manualRetouchRecommended'] for p in products), 'cutouts':sum(p['images'][0]['isolation']=='clean' for p in products), 'photoFallbacks':len(PHOTO), 'derivativesGenerated':len(generated), 'derivativeBytes':sum(size for size,_ in sizes), 'originalBytes':sum(r['bytes'] for r in rows), 'uniqueOriginalBytes':original_unique_bytes, 'catalogueLargestVariantBytes':largest_catalogue, 'catalogueLargestVariantReductionPercent':round(100*(1-largest_catalogue/original_unique_bytes),1), 'largestAsset':{'bytes':max(sizes)[0],'path':max(sizes)[1]}, 'heroFullBytes':sum((ROOT/'public'/h['image'].lstrip('/')).stat().st_size for h in heroes), 'heroMobileBytes':sum((ROOT/'public'/h['small'].lstrip('/')).stat().st_size for h in heroes), 'sourceHashesUnchanged':64}
(ROOT/'docs/catalogue-asset-metrics.json').write_text(json.dumps(metrics, indent=2)+'\n')
print(json.dumps(metrics, indent=2))
