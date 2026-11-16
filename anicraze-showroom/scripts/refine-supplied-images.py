"""Conservative derivatives of supplied photographs; no network or invented detail.

Usage: python scripts/refine-supplied-images.py ORIGINALS FULL_MASKS PRIVATE_MASTERS
Generate masks with extract-catalogue.swift. Originals are SHA-256 checked and
never written. Lossless review masters must remain outside public/ and Git.
"""
import hashlib
import json
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageMath, ImageOps

ROOT = Path(__file__).resolve().parents[1]
SOURCE, MASKS, MASTERS = [Path(p).resolve() for p in sys.argv[1:4]]
assert MASTERS != SOURCE and SOURCE not in MASTERS.parents
assert (ROOT / 'public').resolve() not in (MASTERS, *MASTERS.parents)
rows = json.loads((ROOT/'docs/asset-inventory.json').read_text())
notes = {r['sourceIndex']:r for r in json.loads((ROOT/'scripts/catalogue-annotations.json').read_text())}
manifest = json.loads((ROOT/'src/data/catalogue.json').read_text())
heroes = json.loads((ROOT/'src/data/products.json').read_text())
by_index = {r['index']:r for r in rows}
PHOTO = {3,4,5,12,18,28,30,36,39,51,52,53,58}
MASTERS.mkdir(parents=True,exist_ok=True)
for name,data in [('baseline-catalogue.json',manifest),('baseline-heroes.json',heroes)]:
    path=MASTERS/name
    if not path.exists(): path.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
baseline=json.loads((MASTERS/'baseline-catalogue.json').read_text())
baseline_by_id={p['id']:p for p in baseline['products']}
generated = set()
review = []
workers = ThreadPoolExecutor(max_workers=4)
pending = []

def verify_sources():
    assert len(rows)==64 and len(manifest['products'])==55 and len(heroes)==10
    for row in rows:
        assert hashlib.sha256((SOURCE/row['file']).read_bytes()).hexdigest()==row['sha256'], f"Original changed: {row['index']}"

def original(index):
    return ImageOps.exif_transpose(Image.open(SOURCE/by_index[index]['file'])).convert('RGB')

def polygon(size, points, feather=.4):
    mask=Image.new('L',size)
    ImageDraw.Draw(mask).polygon(points,fill=255)
    return mask.filter(ImageFilter.GaussianBlur(feather)) if feather else mask

def repair_alpha(index, alpha, hero=False):
    holes=[]
    if index==2:
        holes.append([(405,524),(417,534),(434,543),(449,548),(432,558),(424,557),(411,544),(404,534)])
    if index==64:
        holes.extend([
            [(286,528),(296,529),(300,539),(304,553),(303,568),(298,577),(291,578),(291,570),(296,564),(292,562),(287,562),(288,556),(282,555),(286,551),(282,549),(284,540)],
            [(328,529),(341,522),(352,517),(362,519),(366,516),(365,533),(358,538),(343,540),(334,535)]
        ])
    for points in holes:
        # Hand-reviewed openings show the original backdrop, not sculpture.
        alpha=ImageChops.multiply(alpha,ImageOps.invert(polygon(alpha.size,points,.45)))
    if index==18 and hero:
        alpha=ImageChops.lighter(alpha, polygon(alpha.size,[(239,916),(259,884),(299,856),(353,838),(411,824),(475,824),(532,837),(573,858),(592,881),(596,910),(580,938),(546,962),(502,982),(454,997),(400,1005),(349,1001),(298,989),(264,969),(244,948)]))
    if index==30 and hero:
        # Actual base perimeter in SOURCE coordinates. Earlier cropped-mask
        # coordinates left a white tabletop crescent around the black base.
        upper=Image.new('L',alpha.size)
        ImageDraw.Draw(upper).rectangle((0,0,alpha.width,975),fill=255)
        base=polygon(alpha.size,[(178,1096),(192,1062),(221,1033),(261,1012),(313,996),(370,986),(426,978),(482,974),(549,975),(617,979),(679,981),(740,987),(804,988),(868,994),(926,1005),(979,1020),(1027,1042),(1067,1069),(1092,1099),(1105,1125),(1104,1148),(1081,1170),(1047,1189),(999,1205),(943,1218),(878,1227),(807,1234),(728,1239),(650,1238),(566,1234),(480,1226),(400,1219),(329,1209),(270,1194),(225,1176),(193,1154),(179,1132),(178,1114)])
        keep=ImageChops.lighter(upper,base)
        for leg in [
            [(746,880),(802,891),(836,918),(875,943),(907,971),(922,1006),(920,1050),(900,1080),(868,1087),(848,1074),(832,1022),(804,992),(784,960),(763,937)],
            [(277,904),(328,872),(415,897),(443,941),(436,977),(397,1004),(347,1008),(304,996),(280,968)]
        ]:
            keep=ImageChops.lighter(keep,polygon(alpha.size,leg))
        alpha=ImageChops.multiply(alpha,keep)
    if index==39 and hero:
        sword=polygon(alpha.size,[(663,218),(669,216),(891,482),(894,488),(888,484),(663,223)],.3)
        alpha=ImageChops.lighter(alpha,sword)
        head=polygon(alpha.size,[(844,835),(874,825),(909,828),(938,847),(950,879),(949,916),(945,943),(928,964),(901,974),(874,967),(854,954),(844,931),(836,911),(818,913),(810,906),(814,891),(830,877),(835,853)],.35)
        alpha=ImageChops.multiply(alpha,ImageOps.invert(head.filter(ImageFilter.MaxFilter(13))))
        # The detached accessory and its residual shadow are below the visible
        # assembled base in this region. Catalogue retains the complete photo.
        clear=Image.new('L',alpha.size,255)
        ImageDraw.Draw(clear).rectangle((790,845,985,1030),fill=0)
        alpha=ImageChops.multiply(alpha,clear)
    if index==42:
        # Trace only the photographed moulded smoke, not the surrounding cloth.
        for points in [
            [(529,165),(534,161),(544,159),(547,154),(553,152),(560,154),(557,160),(553,166),(546,171),(548,177),(543,181),(537,177),(532,175),(529,170)],
            [(542,177),(550,178),(558,178),(560,183),(557,189),(552,197),(548,201),(540,205),(532,206),(526,209),(521,215),(515,219),(510,223),(506,230),(502,231),(501,226),(506,218),(508,211),(515,208),(519,201),(523,197),(531,199),(538,198),(545,191),(548,185),(542,183)],
            [(502,231),(508,233),(510,241),(507,248),(500,255),(491,258),(482,257),(480,251),(485,249),(492,251),(498,247),(500,241)]
        ]:
            alpha=ImageChops.lighter(alpha,polygon(alpha.size,points,.35))
    # A convincing clear-plastic matte cannot be recovered from source 05
    # without retaining cloth or inventing appearance. Keep its established
    # figure-only decorative view; the complete catalogue photo retains base.
    return alpha

def decontaminate(rgb,alpha):
    """Color-only edge decontamination; never erode hair/sword alpha.

    Nearby opaque foreground and outside background estimate contamination at
    the mask boundary. White-on-white features/unsupported thin parts are left
    unchanged. No generated scene/object pixels and no silhouette-wide erosion.
    """
    core=alpha.filter(ImageFilter.MinFilter(7)).point(lambda a:255 if a>245 else 0)
    support=core.filter(ImageFilter.GaussianBlur(2.4))
    outside=ImageOps.invert(alpha.filter(ImageFilter.MaxFilter(7)))
    background_support=outside.filter(ImageFilter.GaussianBlur(4))
    band=ImageChops.subtract(alpha,alpha.filter(ImageFilter.MinFilter(9))).point(lambda a:255 if a>3 else 0)
    band=ImageChops.multiply(band,support.point(lambda a:255 if a>12 else 0))
    fg=[];bg=[]
    for ch in rgb.split():
        f=ImageChops.multiply(ch,core).filter(ImageFilter.GaussianBlur(2.4))
        b=ImageChops.multiply(ch,outside).filter(ImageFilter.GaussianBlur(4))
        fg.append(ImageMath.lambda_eval(lambda x:x['v']*255/(x['s']+1),v=f.convert('F'),s=support.convert('F')).convert('L'))
        bg.append(ImageMath.lambda_eval(lambda x:x['v']*255/(x['s']+1),v=b.convert('F'),s=background_support.convert('F')).convert('L'))
    contrast=ImageChops.add(ImageChops.add(ImageChops.difference(fg[0],bg[0]),ImageChops.difference(fg[1],bg[1])),ImageChops.difference(fg[2],bg[2]))
    distance=ImageChops.add(ImageChops.add(ImageChops.difference(rgb.getchannel('R'),bg[0]),ImageChops.difference(rgb.getchannel('G'),bg[1])),ImageChops.difference(rgb.getchannel('B'),bg[2]))
    confidence=contrast.point(lambda v:0 if v<45 else min(220,(v-45)*3))
    proximity=distance.point(lambda v:max(0,255-v*2))
    amount=ImageChops.multiply(ImageChops.multiply(band,confidence),proximity)
    amount=ImageChops.multiply(amount,background_support.point(lambda v:255 if v>6 else 0))
    return Image.merge('RGB',tuple(Image.composite(f,c,amount) for f,c in zip(fg,rgb.split())))

def enhance(rgb,index):
    tuning=notes[index]['enhancement']
    # A very small median blend reduces JPEG speckle without smoothing sculpt.
    rgb=Image.blend(rgb,rgb.filter(ImageFilter.MedianFilter(3)),.035 if index!=64 else .015)
    brightness=tuning['brightness']
    if index==2: brightness=1.11
    if index==18: brightness=max(brightness,1.035)
    if index==39: brightness=max(brightness,1.045)
    rgb=ImageEnhance.Brightness(rgb).enhance(brightness)
    rgb=ImageEnhance.Contrast(rgb).enhance(tuning['contrast'])
    rgb=ImageEnhance.Color(rgb).enhance(tuning['saturation'])
    shift=max(-.02,min(.02,tuning['temperatureKelvinShift']/20000))
    if shift:
        r,g,b=rgb.split();rgb=Image.merge('RGB',(r.point(lambda v:round(v*(1+shift))),g,b.point(lambda v:round(v*(1-shift)))))
    return rgb.filter(ImageFilter.UnsharpMask(radius=.45 if index!=64 else .3,percent=38 if index!=64 else 22,threshold=5))

def cutout(index,hero=False):
    rgb=original(index)
    full=Image.open(MASKS/f'{index:02d}-full.png').convert('RGBA')
    assert full.size==rgb.size, f'Source-coordinate mask mismatch: {index}'
    alpha=repair_alpha(index,full.getchannel('A'),hero)
    rgb=enhance(decontaminate(rgb,alpha),index)
    rgb.putalpha(alpha)
    bbox=alpha.point(lambda v:255 if v>5 else 0).getbbox()
    assert bbox
    x0,y0,x1,y1=bbox
    return rgb.crop((max(0,x0-3),max(0,y0-3),min(rgb.width,x1+3),min(rgb.height,y1+3)))

def photo(index):
    rgb=original(index)
    if index in {12,28,36,51,52,53,58}:
        return enhance(rgb,index)
    x0,y0,x1,y1=notes[index]['cropSuggestion'];pad=.04
    box=(int(max(0,x0-pad)*rgb.width),int(max(0,y0-pad)*rgb.height),int(min(1,x1+pad)*rgb.width),int(min(1,y1+pad)*rgb.height))
    return enhance(rgb.crop(box),index)

def export(image,slug,hero=False):
    digest=hashlib.sha256(image.tobytes()+b'supplied-refinement-v1').hexdigest()[:10]
    folder='hero/refined' if hero else 'catalogue/refined'
    target=ROOT/'public'/folder;target.mkdir(parents=True,exist_ok=True)
    image.save(MASTERS/(slug+('-hero' if hero else '')+'.png'))
    native=max(image.size);variants=[]
    for edge in sorted({min(x,native) for x in [360,760,1280]}):
        scaled=image.copy();scaled.thumbnail((edge,edge),Image.Resampling.LANCZOS)
        quality=80 if edge==360 else (91 if hero else 90) if edge==native else 86
        name=f'{slug}-{digest}-{scaled.width}w.webp';path=target/name
        cached=False
        if path.is_file():
            try:
                with Image.open(path) as existing:
                    cached=existing.size==scaled.size
                    existing.verify()
            except (OSError,ValueError):
                cached=False
        if not cached:
            pending.append(workers.submit(scaled.save,path,'WEBP',quality=quality,method=6,exact=True))
        generated.add(path);variants.append(dict(src=f'/{folder}/{name}',width=scaled.width,height=scaled.height))
    return variants

verify_sources()
for product in manifest['products']:
    data=product['images'][0];index=data['sourceIndex'];old=baseline_by_id[product['id']]['images'][0]['detail']
    image=photo(index) if index in PHOTO else cutout(index)
    variants=export(image,product['slug'])
    quality='conservatively refined supplied photo / source-limited' if index in PHOTO else 'source-pixel matte refinement / source-limited'
    isolation='photo-retained' if index in PHOTO else 'clean'
    data.update(src=variants[-1]['src'],thumbnail=variants[0]['src'],card=variants[min(1,len(variants)-1)]['src'],detail=variants[-1]['src'],width=image.width,height=image.height,aspectRatio=round(image.width/image.height,6),variants=variants,qualityStatus=quality,isolation=isolation)
    product.update(aspectRatio=data['aspectRatio'],qualityStatus=quality)
    review.append(dict(sourceIndex=index,id=product['id'],before=old,after=data['detail'],presentation=isolation,width=image.width,height=image.height))
    print(f'REFINED {index:02d} {product["id"]}',flush=True)
by_product={p['id']:p for p in manifest['products']}
for source in manifest['sources']:
    p=by_product[source['websiteProductId']];d=p['images'][0]
    source.update(displayImage=d['card'],optimizedImage=d['detail'],thumbnail=d['thumbnail'],qualityStatus=p['qualityStatus'],isolation=d['isolation'],aspectRatio=d['aspectRatio'])
for hero in heroes:
    index=hero['sourceIndex']
    if index in {5,18,30,39}:
        image=cutout(index,hero=True);variants=export(image,hero['id'],True)
        width,height=image.size
    else:
        data=by_product[hero['id']]['images'][0]
        variants=data['variants'];width,height=data['width'],data['height']
    hero.update(image=variants[-1]['src'],small=variants[min(1,len(variants)-1)]['src'],variants=variants,width=width,height=height)
    if index==5:
        hero['presentationNote']='Figure-only decorative view; original clear base remains in the full catalogue photograph. Rejected artificial-rim matte; no clear-plastic appearance was invented.'
for task in pending:
    task.result()
workers.shutdown()
for path,data in [(ROOT/'src/data/catalogue.json',manifest),(ROOT/'src/data/products.json',heroes)]:
    path.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
first=heroes[0];preload=f'<link rel="preload" as="image" href="{first["image"]}" imagesrcset="'+', '.join(f'{v["src"]} {v["width"]}w' for v in first['variants'])+'" imagesizes="(max-width: 700px) 75vw, 42vw" />'
index=ROOT/'index.html';index.write_text(re.sub(r'<link rel="preload" as="image"[^>]+/>',preload,index.read_text()))
verify_sources()
# Remove only this tool's unreferenced, temporary refinement candidates. Keep
# deployed/legacy folders intact for cached pages and rollback.
for folder in ('catalogue/refined','hero/refined'):
    for path in (ROOT/'public'/folder).glob('*.webp'):
        if path not in generated: path.unlink()
result=dict(sourceCount=64,uniqueProducts=55,heroes=10,externallySourcedReplacements=0,generatedAssets=len(generated),activeGeneratedBytes=sum(p.stat().st_size for p in generated),photoFallbackSources=sorted(PHOTO),products=review)
(MASTERS/'refinement-manifest.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({k:v for k,v in result.items() if k!='products'},indent=2))
