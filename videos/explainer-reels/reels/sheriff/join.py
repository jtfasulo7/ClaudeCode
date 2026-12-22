"""Links the shot frames into out/sheriff/film/%05d.png on the film clock, then black up to 99.1 s: py -3.13 reels/sheriff/join.py. The rim shot starts 2.5 s in: the hill shot now covers the first part of that walk."""
import glob, os, shutil
from PIL import Image
film = 'out/sheriff/film'; shutil.rmtree(film, True); os.makedirs(film); n = 0
for s, first, want in (('porch', 0, 348), ('drive', 0, 240), ('dash', 0, 630), ('bodycam', 0, 600), ('hill', 0, 180), ('rim', 75, 405), ('aerial', 0, 510)):
    fs = sorted(glob.glob(f'out/sheriff/shots/{s}/*.png'))[first:]; assert len(fs) == want, (s, len(fs))
    for f in fs: os.link(f, f'{film}/{n:05d}.png'); n += 1
assert n == 2913, n; Image.new('RGB', (1080, 1920)).save(f'{film}/black.png')
while n < 2973: shutil.copy(f'{film}/black.png', f'{film}/{n:05d}.png'); n += 1
os.remove(f'{film}/black.png'); print(n, 'frames')
