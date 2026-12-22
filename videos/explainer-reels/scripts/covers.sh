# Redraws the cover concepts: bash scripts/covers.sh "<plate frames>" "<cover frames>"
[ -n "$1" ] && node scripts/covers.mjs CoverPlate public/brand/plate- $1 2>&1 | grep -i error | grep -v "Info Log" | cut -c1-300
py -3.13 - <<'P'
from PIL import Image, ImageFilter
import numpy as np
d='public/brand/'; m=np.asarray(Image.open(d+'plate-1.png').convert('RGB')).astype(float); b=np.asarray(Image.open(d+'plate-0.png').convert('RGB'))
head=np.clip((m[...,1]-190)/25,0,1); body=np.clip((m[...,0]-m[...,1]-60)/40,0,1)*(1-head)
im=lambda a:Image.fromarray((a*255).astype('uint8')); s=im(head); Image.merge('RGBA',[Image.new('L',s.size,255)]*3+[s]).save(d+'mask.png')
inner=np.asarray(s.filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(30)))/255
al=np.maximum(head*np.clip((1-inner)*1.5,0,1),body); Image.fromarray(np.dstack([b,(al*255).astype('uint8')]).astype('uint8'),'RGBA').save(d+'rim.png')
P
node scripts/covers.mjs Cover out/brand/cover- $2 2>&1 | grep -i error | cut -c1-300
cd out/brand; for r in 0 1; do ffmpeg -v error -y $(for i in 0 1 2 3 4 5; do echo -n "-i cover-$((r*6+i)).png "; done) -filter_complex "hstack=inputs=6,scale=2160:-2" chk/row$r.jpg; done; ffmpeg -v error -y -i chk/row0.jpg -i chk/row1.jpg -filter_complex vstack chk/covers.jpg
