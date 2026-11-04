"""Reproducible website derivatives. Never modifies the supplied originals."""
from pathlib import Path
from PIL import Image, ImageOps, ImageDraw
import json, shutil, sys

work=Path(__file__).resolve().parents[1]
audit=Path(sys.argv[1]); cutouts=Path(sys.argv[2]); source=Path(sys.argv[3])
metadata=audit/'inventory.json'
if not metadata.exists(): metadata=audit/'asset-inventory.json'
rows=json.loads(metadata.read_text())
names=[
('Nezuko Kamado','Demon Slayer'),('Luffy · seated','One Piece'),('Blue-haired Dragon Ball figure','Dragon Ball'),('Goku · black hair','Dragon Ball'),('Goku · Ultra Instinct','Dragon Ball'),('Luffy · white shirt','One Piece'),('Luffy · red shirt','One Piece'),('Luffy · blue shirt','One Piece'),('Goku · standing','Dragon Ball'),('Kakashi Hatake','Naruto'),('Boa Hancock','One Piece'),('Dragon Ball figure set','Dragon Ball'),('Naruto Uzumaki','Naruto'),('Akaza · standing','Demon Slayer'),('Nezuko · standing','Demon Slayer'),('Akaza · fighting pose','Demon Slayer'),('Zenitsu Agatsuma','Demon Slayer'),('Kyojuro Rengoku','Demon Slayer'),('Lionel Messi · Argentina kit','Football'),('Tanjiro · standing','Demon Slayer'),('Cristiano Ronaldo · yellow kit','Football'),('Lionel Messi · pink kit','Football'),('Wolverine','Marvel'),('Cristiano Ronaldo · Portugal kit','Football'),('Zenitsu · boxed figure','Demon Slayer'),('Gogeta','Dragon Ball'),('Deadpool','Marvel'),('Shin-chan figure set','Shin-chan'),('Itachi · standing','Naruto'),('Tanjiro · water dragon','Demon Slayer'),('Goku · Super Saiyan','Dragon Ball'),('Toji Fushiguro','Jujutsu Kaisen'),('Inosuke Hashibira','Demon Slayer'),('Gyutaro · variant','Demon Slayer'),('Tengen Uzui','Demon Slayer'),('Unverified label / character mismatch','Unverified'),('Wolverine · duplicate','Marvel'),('Gyutaro · alternate view','Demon Slayer'),('Roronoa Zoro','One Piece'),('Deadpool · duplicate','Marvel'),('Satoru Gojo · boxed figure','Jujutsu Kaisen'),('Sanji','One Piece'),('Luffy & Shanks','One Piece'),('Solo Leveling sword figure','Solo Leveling'),('Kakashi · duplicate','Naruto'),('Sanji · white suit','One Piece'),('Gogeta · duplicate','Dragon Ball'),('Iron Spider','Marvel'),('Spider-Man figure set','Marvel'),('Deadpool figure set','Marvel'),('Superman','DC'),('Avengers figure set','Marvel'),('Batman','DC'),('Hulkbuster','Marvel'),('Hulk & Hulkbuster set','Marvel'),('Beerus','Dragon Ball'),('Sasuke Uchiha','Naruto'),('Harry Potter figure set','Harry Potter'),('Kakashi · duplicate','Naruto'),('Naruto · duplicate','Naruto'),('Zenitsu boxed · duplicate','Demon Slayer'),('Ronaldo Portugal · duplicate','Football'),('Messi Argentina · duplicate','Football'),('Itachi Uchiha','Naruto')]
hero=[(10,'kakashi-hatake','Kakashi Hatake','Naruto','#82c4d8','A calm presence. An unmistakable silhouette.'),(13,'naruto-uzumaki','Naruto Uzumaki','Naruto','#f6b66c','All that energy. In one small moment.'),(1,'nezuko-kamado','Nezuko Kamado','Demon Slayer','#e8a2b6','A little softness. A lot of spirit.'),(2,'monkey-d-luffy','Monkey D. Luffy','One Piece','#d6a45c','Adventure starts with a familiar smile.'),(5,'goku-ultra-instinct','Goku · Ultra Instinct','Dragon Ball','#c4c9e9','A presence that needs no introduction.'),(18,'kyojuro-rengoku','Kyojuro Rengoku','Demon Slayer','#ed9168','Bring a little fire to your collection.'),(30,'tanjiro-kamado','Tanjiro Kamado','Demon Slayer','#77c1c2','A favourite scene, made tangible.'),(39,'roronoa-zoro','Roronoa Zoro','One Piece','#b0bb78','For the ones who take their own path.'),(42,'sanji','Sanji','One Piece','#e8bb77','Every detail has its own character.'),(64,'itachi-uchiha','Itachi Uchiha','Naruto','#c38b8a','The characters that stay with you.')]
out=work/'public/products'; out.mkdir(parents=True,exist_ok=True)
products=[]
for idx,slug,name,universe,accent,story in hero:
    im=Image.open(cutouts/f'{idx:02d}.png').convert('RGBA')
    if idx==30:
        # Restricted matte around the display base removes the tabletop, not merchandise.
        from PIL import ImageChops
        mask=Image.new('L',im.size,0);d=ImageDraw.Draw(mask)
        d.polygon([(0,0),(1275,0),(1275,900),(916,900),(925,920),(955,932),(1003,954),(1043,980),(1072,1012),(1095,1045),(1106,1076),(1094,1100),(1063,1122),(1010,1141),(949,1154),(875,1165),(782,1172),(687,1176),(579,1173),(474,1164),(379,1154),(300,1141),(243,1123),(201,1102),(176,1085),(169,1065),(177,1028),(197,995),(222,967),(254,947),(290,933),(344,921),(399,914),(440,907),(440,900),(0,900)],fill=255)
        im.putalpha(ImageChops.multiply(im.getchannel('A'),mask))
    if idx==39:
        # The separate accessory head is below the main base, outside the hero object.
        mask=Image.new('L',im.size,255); d=ImageDraw.Draw(mask)
        d.rectangle((int(im.width*.61),int(im.height*.86),im.width,im.height),fill=0)
        from PIL import ImageChops
        im.putalpha(ImageChops.multiply(im.getchannel('A'),mask))
    bbox=im.getbbox(); im=im.crop(bbox)
    for size in (480,960):
        derivative=ImageOps.contain(im,(size,size))
        derivative.save(out/f'{slug}-{size}.webp','WEBP',quality=85,method=6)
    products.append({'id':slug,'name':name,'universe':universe,'category':'Action Figures','image':f'/products/{slug}-960.webp','small':f'/products/{slug}-480.webp','width':im.width,'height':im.height,'accent':accent,'story':story,'sourceIndex':idx,'alt':f'{name} collectible figure, isolated from the supplied product photograph'})
# Category image is a real supplied set, cropped to exclude the supplier labels.
setrow=rows[57]
with Image.open(source/setrow['file']) as im:
    im=im.crop((115,145,1165,940)); im.thumbnail((900,700)); im.save(out/'figure-sets.webp','WEBP',quality=82,method=6)
(work/'src/data').mkdir(parents=True,exist_ok=True)
(work/'src/data/products.json').write_text(json.dumps(products,indent=2))
docs=work/'docs';docs.mkdir(exist_ok=True)
hero_indices={x[0] for x in hero}
for row,(name,universe) in zip(rows,names):
    row.update({'likelyProduct':name,'universe':universe,'category':'Figure Sets' if 'set' in name.lower() or name=='Luffy & Shanks' else 'Action Figures','backgroundRemoval':'required for spatial hero; originals are opaque','heroSelected':row['index'] in hero_indices,'suitableFor':'hero / card / detail (cutout reviewed)' if row['index'] in hero_indices else 'catalogue/card/detail after review; not decorative filler','confidence':'review required: printed label conflicts with depicted character' if row['index']==36 else 'visual identification; not an ERP product-ID match'})
(docs/'asset-inventory.json').write_text(json.dumps(rows,indent=2))
report=['# Supplied asset inventory','',f'{len(rows)} JPEG originals; {sum(r["bytes"] for r in rows):,} bytes; no alpha channels. Originals remain outside this app and unchanged.','', 'Names are visual identifications, not authoritative catalogue IDs. No prices, sizes, licensing claims, or stock availability are inferred. Image 36 has a conflicting source label and is excluded from the public preview.','', '| # | Source filename | Likely product | Category / universe | Dimensions / ratio | Transparency | Hero / use |','|---|---|---|---|---|---|---|']
for r in rows: report.append(f'| {r["index"]:02d} | {r["file"]} | {r["likelyProduct"]} | {r["category"]} / {r["universe"]} | {r["width"]}×{r["height"]} / {r["aspect"]} | None; removal required | {"Selected hero, card, detail" if r["heroSelected"] else "Catalogue review"} |')
report+=['','## Hero selections','', 'Kakashi and Naruto: dynamic blue effects and strong complementary silhouettes. Nezuko: a distinct pink/red profile. Luffy: a seated silhouette. Goku: a silver/orange vertical form. Rengoku: a warm flame palette. Tanjiro: the strongest wide water-effect composition. Zoro: a wide, sword-led silhouette. Sanji: a slim black/gold composition. Itachi: a sculptural red/black display.','', 'Local Apple Vision instance masks were used for the ten hero derivatives; the Tanjiro tabletop and Zoro detached accessory received restricted matte cleanup. This is photo extraction, not generated merchandise. Reviewed at contact-sheet and individual scale. Fine hair/sword edges still benefit from a human retoucher before a public launch.','', 'Eight exact duplicate groups contain nine repeated files: 10/45/59, 13/60, 19/63, 23/37, 24/62, 25/61, 26/47, 27/40. The 64 originals represent 55 unique image hashes, not necessarily 55 distinct products.','', 'No store photography or verified social profile URLs were supplied. Six permanent location addresses and the official +91 80105 26600 contact are drawn from existing public-website documentation. The two event entries have no fixed public address and are not published as permanent stores.']
(docs/'asset-audit.md').write_text('\n'.join(report)+'\n')
print('Prepared',len(products),'hero products and 64 inventory records')
