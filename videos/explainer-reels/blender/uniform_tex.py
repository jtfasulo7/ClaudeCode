"""Turns MakeHuman's male_casualsuit02 texture into James's uniform: khaki shirt (logo and stripes gone, a gold star badge on the left chest), dark olive trousers.
py -3.13 blender/uniform_tex.py <male_casualsuit02_diffuse.png> <sheriff_uniform_diffuse.png>"""
import sys, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
src, dst = sys.argv[1], sys.argv[2]; im = np.asarray(Image.open(src).convert('RGB')).astype(float) / 255; H, W, _ = im.shape
lum = im @ [0.3, 0.59, 0.11]; r, g, b = im[..., 0], im[..., 1], im[..., 2]; Y, X = np.mgrid[0:H, 0:W] / np.array([H, W])[:, None, None]
shirt = (Y < 0.40) | ((X > 0.73) & (Y > 0.60))                                             # body panels on top, the lower sleeve piece at bottom right
odd = (r > b + 0.05) | ((np.abs(r - g) < 0.06) & (np.abs(g - b) < 0.06)) | ((b > 0.55) & (r < 0.15)) | (((X - 0.555) ** 2 + (Y - 0.17) ** 2) < 0.068 ** 2)  # stripes, collar, and the whole logo disc
odd = np.asarray(Image.fromarray((odd * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0
fill = np.asarray(Image.fromarray((np.where(odd, np.median(lum[shirt]), lum) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(30))).astype(float) / 255
base = np.where(odd, fill, lum); g0 = base[shirt & ~odd].mean(); grain = base - g0
khaki, olive = np.array([0.62, 0.53, 0.37]), np.array([0.25, 0.23, 0.18])
jeans = olive * (1 + (lum - lum[~shirt].mean())[..., None] * 0.9)
out = np.where(shirt[..., None], khaki * (1 + grain[..., None] * 1.8), jeans)
img = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)); d = ImageDraw.Draw(img)
cx, cy, R = 0.635 * W, 0.135 * H, 0.022 * W                                               # badge over the wearer's left chest
star = [(cx + (R if i % 2 == 0 else R * 0.45) * math.sin(i * math.pi / 5), cy - (R if i % 2 == 0 else R * 0.45) * math.cos(i * math.pi / 5)) for i in range(10)]
d.ellipse([cx - R * 1.15, cy - R * 1.15, cx + R * 1.15, cy + R * 1.15], fill=(150, 116, 48)); d.polygon(star, fill=(214, 176, 82), outline=(120, 90, 35))
img.save(dst); print('ok')
