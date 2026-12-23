"""Launch square and quiz end card with the current credit line."""
from stills import still,end
from render import end as end_card
from PIL import Image,ImageDraw,ImageFont
still('qend',lambda:[end('How many did you get? Comment your score.')],0,1)
end_card(1350).save('out2/c6.jpg',quality=92)
SRC='/home/user/solus/assets/launch/square-1080.jpg'
o=Image.open(SRC).convert('RGB');im=o.copy();strip=o.crop((40,952,1040,966))
for y in range(970,1012,14):im.paste(strip,(40,y))
im.paste(o.crop((740,960,1040,1024)),(740,960))
d=ImageDraw.Draw(im);d.text((64,976),'From two co-founders',font=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Medium.otf',28),fill=(246,241,232))
im.save('out2/launch-square.jpg',quality=94)
