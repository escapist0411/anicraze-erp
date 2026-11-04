"""Verify source coverage and real responsive-image metadata, without writes.

Usage: python scripts/check-catalogue.py /path/to/Anicraze_products
Requires Pillow, as does the derivative builder. Does not contact the ERP.
"""
from collections import defaultdict
from pathlib import Path
from urllib.parse import unquote, urlsplit
import hashlib
import json
import re
import sys

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
HERO_INDICES = {1, 2, 5, 10, 13, 18, 30, 39, 42, 64}
EXPECTED_DUPLICATES = {37: 23, 40: 27, 45: 10, 47: 26, 59: 10, 60: 13, 61: 25, 62: 24, 63: 19}
errors = []
inspected_images = set()


def require(condition, message):
    if not condition:
        errors.append(message)


def load(relative):
    try:
        return json.loads((ROOT / relative).read_text())
    except (OSError, ValueError) as exc:
        raise SystemExit(f"FAIL: Cannot read {relative}: {exc}") from exc


def local_image(reference):
    if not isinstance(reference, str):
        errors.append(f"Invalid image reference: {reference!r}")
        return None
    parsed = urlsplit(reference)
    decoded = unquote(parsed.path)
    if parsed.scheme or parsed.netloc or parsed.query or parsed.fragment or not decoded.startswith('/') or '..' in Path(decoded).parts:
        errors.append(f"Nonlocal/unsafe image reference: {reference}")
        return None
    public = (ROOT / 'public').resolve()
    path = (public / decoded.lstrip('/')).resolve()
    if public not in path.parents:
        errors.append(f"Image reference escapes public directory: {reference}")
        return None
    if not path.is_file():
        errors.append(f"Missing image: {reference}")
        return None
    return path


def variants(owner, label):
    native_width, native_height = owner.get('width', 0), owner.get('height', 0)
    require(isinstance(native_width, int) and native_width > 0 and isinstance(native_height, int) and native_height > 0, f"{label}: missing valid native dimensions")
    candidates = owner.get('variants', [])
    require(isinstance(candidates, list) and bool(candidates), f"{label}: no responsive variants")
    previous_width = 0
    refs = set()
    for variant in candidates:
        ref = variant.get('src')
        width, height = variant.get('width', 0), variant.get('height', 0)
        require(isinstance(width, int) and width > 0 and isinstance(height, int) and height > 0, f"{label}: invalid variant dimensions")
        require(width <= native_width and height <= native_height, f"{label}: variant upscaled beyond declared native dimensions")
        require(width > previous_width, f"{label}: widths must increase without duplicate descriptors")
        previous_width = width
        require(ref not in refs, f"{label}: duplicate responsive image URL")
        refs.add(ref)
        path = local_image(ref)
        if path is None:
            continue
        try:
            with Image.open(path) as im:
                require(im.format == 'WEBP', f"{label}: derivative is not a WebP: {ref}")
                require(im.size == (width, height), f"{label}: actual pixels {im.size} differ from {width}×{height} descriptor: {ref}")
                im.verify()
            inspected_images.add(path)
        except (OSError, ValueError) as exc:
            errors.append(f"{label}: unreadable image {ref}: {exc}")
    return refs


def main():
    if len(sys.argv) != 2:
        raise SystemExit('Usage: check-catalogue.py ORIGINAL_IMAGE_DIRECTORY')
    source = Path(sys.argv[1]).resolve()
    inventory = load('docs/asset-inventory.json')
    annotations = load('scripts/catalogue-annotations.json')
    manifest = load('src/data/catalogue.json')
    heroes = load('src/data/products.json')
    require(len(inventory) == 64, 'Inventory must contain 64 source records')
    require(len(annotations) == 64, 'Annotations must cover all 64 source records')
    by_index = {row['index']: row for row in inventory}
    notes = {row['sourceIndex']: row for row in annotations}
    require(set(by_index) == set(range(1, 65)), 'Inventory source indices must be exactly 1–64')
    require(set(notes) == set(by_index), 'Annotation indices must match the source inventory exactly')
    actual_files = {p.name for p in source.iterdir() if p.is_file() and p.suffix.lower() in {'.jpg', '.jpeg', '.png', '.webp'}}
    require(actual_files == {r['file'] for r in inventory}, 'Original-image directory differs from reviewed source filenames')
    hashes = defaultdict(list)
    for index, row in by_index.items():
        path = (source / row['file']).resolve()
        require(path.parent == source, f'Source {index}: unsafe source filename')
        if path.parent != source or not path.is_file():
            errors.append(f'Source {index}: original missing')
            continue
        actual_hash = hashlib.sha256(path.read_bytes()).hexdigest()
        require(actual_hash == row['sha256'], f'Source {index}: original SHA-256 changed')
        hashes[actual_hash].append(index)
    require(len(hashes) == 55, 'Original images must have exactly 55 unique SHA-256 values')
    actual_duplicates = {i: min(group) for group in hashes.values() for i in group if i != min(group)}
    require(actual_duplicates == EXPECTED_DUPLICATES, 'Exact duplicate groups changed')
    require({i: a.get('duplicateOf') for i, a in notes.items() if a.get('duplicateOf') is not None} == EXPECTED_DUPLICATES, 'Annotation duplicate mapping differs from actual hashes')

    products = manifest.get('products', [])
    sources = manifest.get('sources', [])
    require(manifest.get('sourceCount') == 64 and len(sources) == 64, 'Manifest must account for all 64 source files')
    require(len(products) == 55, 'Catalogue must display exactly 55 unique supplied presentations')
    products_by_id = {p.get('id'): p for p in products}
    require(len(products_by_id) == len(products), 'Duplicate website product IDs')
    slugs = [p.get('slug', '') for p in products]
    require(len(set(slugs)) == len(products) and all(re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', s) for s in slugs), 'Slugs must be unique URL-safe names')
    primary_images = {}
    for product in products:
        pid = product.get('id')
        require(pid == product.get('slug'), f'{pid}: product ID and route slug must match')
        for field in ('name', 'franchise', 'category', 'identityStatus', 'qualityStatus'):
            require(bool(product.get(field)), f'{pid}: missing {field}')
        require(product.get('identityStatus') in {'confident', 'uncertain'}, f'{pid}: invalid identity status')
        require(product.get('category') in {'Action Figures', 'Figure Sets'}, f'{pid}: unsupported category')
        require(isinstance(product.get('manualRetouchRecommended'), bool), f'{pid}: missing explicit retouch flag')
        require(bool(product.get('images')), f'{pid}: no product detail image')
        for image in product.get('images', []):
            index = image.get('sourceIndex')
            row = by_index.get(index)
            require(row is not None and index not in EXPECTED_DUPLICATES, f'{pid}: image references unknown/redundant source {index}')
            if row is None:
                continue
            require(index not in primary_images, f'Source {index}: appears in multiple catalogue presentations')
            primary_images[index] = image
            require(image.get('sourceFilename') == row['file'], f'{pid}: source filename mismatch')
            require(image.get('width', 0) <= row['width'] and image.get('height', 0) <= row['height'], f'{pid}: declared native crop exceeds source dimensions')
            refs = variants(image, pid)
            for field in ('src', 'thumbnail', 'card', 'detail'):
                require(image.get(field) in refs, f'{pid}: {field} does not reference a declared responsive variant')
            require(bool(image.get('alt')), f'{pid}: missing image alt text')
            require(image.get('isolation') in {'clean', 'photo-retained'}, f'{pid}: missing isolation decision')
            require(image.get('aspectRatio', 0) > 0 and abs(image.get('aspectRatio', 0) - image['width'] / image['height']) < 0.00001, f'{pid}: incorrect image aspect ratio')
    require(set(primary_images) == set(by_index) - set(EXPECTED_DUPLICATES), 'Every usable nonduplicate source must appear in the catalogue')
    source_indices = [s.get('sourceIndex') for s in sources]
    require(len(set(source_indices)) == 64 and set(source_indices) == set(by_index), 'Manifest source coverage is incomplete or duplicated')
    for entry in sources:
        index = entry['sourceIndex']
        row = by_index[index]
        duplicate = EXPECTED_DUPLICATES.get(index)
        primary = duplicate or index
        product = products_by_id.get(entry.get('websiteProductId'))
        require(product is not None, f'Source {index}: no valid website product ID')
        require(entry.get('duplicateOf') == duplicate and entry.get('status') == ('duplicate' if duplicate else 'included'), f'Source {index}: wrong deduplication status')
        require(entry.get('sha256') == row['sha256'] and entry.get('sourceFilename') == row['file'], f'Source {index}: source identity mismatch')
        image = primary_images.get(primary)
        if product is None or image is None:
            continue
        require(product.get('images', [{}])[0].get('sourceIndex') == primary, f'Source {index}: maps to the wrong product')
        for field in ('name', 'franchise', 'category', 'slug', 'identityStatus', 'qualityStatus', 'manualRetouchRecommended'):
            require(entry.get(field) == product.get(field), f'Source {index}: metadata mismatch for {field}')
        for source_field, image_field in [('displayImage', 'card'), ('optimizedImage', 'detail'), ('thumbnail', 'thumbnail')]:
            require(entry.get(source_field) == image.get(image_field), f'Source {index}: wrong {source_field} derivative')
            local_image(entry.get(source_field))
    require(len(heroes) == 10 and {h.get('sourceIndex') for h in heroes} == HERO_INDICES, 'Homepage must retain exactly the approved ten sources')
    require(len({h.get('id') for h in heroes}) == 10, 'Homepage hero IDs are duplicated')
    for hero in heroes:
        label = 'Hero ' + str(hero.get('id'))
        refs = variants(hero, label)
        require(hero.get('id') in products_by_id, f'{label}: missing matching catalogue route')
        for field in ('image', 'small'):
            require(hero.get(field) in refs, f'{label}: {field} is not a declared responsive image')
        original = by_index.get(hero.get('sourceIndex'), {})
        require(hero.get('width', 0) <= original.get('width', 0) and hero.get('height', 0) <= original.get('height', 0), f'{label}: declared native size exceeds original source')
    print(f'Original source hashes: {len(by_index)}/64 verified')
    print(f'Catalogue coverage: {len(products)}/55 unique presentations; {len(actual_duplicates)} exact repeats mapped')
    print(f'Responsive WebP assets inspected: {len(inspected_images)}')
    print(f'Homepage heroes: {len(heroes)}/10')
    if errors:
        for error in errors:
            print('FAIL:', error)
        raise SystemExit(f'Catalogue validation FAILED: {len(errors)} issue(s)')
    print('Catalogue validation PASS: metadata, hashes, references, actual pixel descriptors and native-size limits')


if __name__ == '__main__':
    main()
