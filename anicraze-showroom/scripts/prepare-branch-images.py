"""Resize temporary branch visuals only; never modify the source PNGs."""
from pathlib import Path
from PIL import Image, ImageOps
import hashlib
import json

root = Path(__file__).resolve().parents[1]
output = root / 'public/branches'
output.mkdir(parents=True, exist_ok=True)
report = []
for branch in ('elpro', 'westend'):
    source = root / f'assets/branches/{branch}-retail-concept-source.png'
    source_hash = hashlib.sha256(source.read_bytes()).hexdigest()
    image = ImageOps.exif_transpose(Image.open(source)).convert('RGB')
    digest = source_hash[:10]
    variants = []
    for width in (640, 960, 1440):
        target_width = min(width, image.width)
        resized = image.resize((target_width, round(image.height * target_width / image.width)), Image.Resampling.LANCZOS)
        filename = f'{branch}-retail-concept-{digest}-{target_width}w.webp'
        path = output / filename
        quality = 84
        resized.save(path, 'WEBP', quality=quality, method=6)
        while path.stat().st_size > 290000 and quality > 72:
            quality -= 3
            resized.save(path, 'WEBP', quality=quality, method=6)
        assert path.stat().st_size < 300000, 'Branch visual exceeds requested size target'
        variants.append({'src':f'/branches/{filename}', 'width':resized.width, 'height':resized.height, 'bytes':path.stat().st_size, 'quality':quality})
    assert hashlib.sha256(source.read_bytes()).hexdigest() == source_hash
    report.append({'branch':branch, 'source':str(source.relative_to(root)), 'sourceSha256':source_hash, 'sourceWidth':image.width, 'sourceHeight':image.height, 'provenance':'AI-generated illustrative retail concept; not an actual branch photograph', 'variants':variants})
(root/'docs/branch-image-metrics.json').write_text(json.dumps(report, indent=2)+'\n')
print(json.dumps(report, indent=2))
