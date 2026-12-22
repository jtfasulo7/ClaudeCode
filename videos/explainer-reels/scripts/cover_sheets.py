"""Lays the 12 cover concepts out as 4 sheets, with the 3:4 crop Instagram's grid shows. py -3.13 scripts/cover_sheets.py"""
from PIL import Image, ImageDraw, ImageFont
F = 'C:/Windows/Fonts/'; f = ImageFont.truetype(F + 'seguibl.ttf', 44); n = ['1  ONE COLOR', '2  THE LABEL', '3  IN YOUR HEAD', '4  MOVIE NIGHT']
for c in range(4):
    W = Image.new('RGB', (1560, 1500), '#101216'); d = ImageDraw.Draw(W); d.text((30, 22), n[c], font=f, fill='#fff')
    for i in range(3):
        im = Image.open(f'out/brand/cover-{c * 3 + i}.png').convert('RGB'); W.paste(im.resize((490, 871), 3), (30 + i * 505, 100)); W.paste(im.crop((0, 240, 1080, 1680)).resize((300, 400), 3), (325 + i * 304, 1050))
    d.text((30, 1060), 'On your\nprofile\ngrid', font=ImageFont.truetype(F + 'seguisb.ttf', 38), fill='#9aa3b0'); W.save(f'out/brand/concept-{c + 1}.png')
