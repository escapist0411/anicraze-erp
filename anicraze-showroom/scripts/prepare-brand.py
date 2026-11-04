from pathlib import Path
from PIL import Image, ImageOps, ImageDraw, ImageFont
import sys
out=Path(__file__).resolve().parents[1]/'public/brand'
out.mkdir(exist_ok=True)
logo=Image.open(sys.argv[1]).convert('RGBA')
logo=ImageOps.contain(logo,(720,260));logo.save(out/'logo.webp','WEBP',quality=90,method=6)
og=Image.new('RGB',(1200,630),'#101011')
thumb=ImageOps.contain(logo,(235,85));og.paste(thumb,(65,45),thumb)
product=Image.open(out.parent/'products/kakashi-hatake-960.webp').convert('RGBA');product=ImageOps.contain(product,(520,555));og.paste(product,(650,50),product)
draw=ImageDraw.Draw(og)
font=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf',76)
small=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf',18)
draw.text((65,235),'Your world.',font=font,fill='#f0eee7');draw.text((65,320),'Your fandom.',font=font,fill='#939089')
draw.text((68,465),'ANIME. COLLECTIBLES. CULTURE.',font=small,fill='#bcb7ab')
draw.line((65,550,1135,550),fill='#3c3734');draw.text((65,580),'ANICRAZE.COM',font=small,fill='#bcb7ab')
og.save(out/'og.jpg',quality=86,optimize=True)
