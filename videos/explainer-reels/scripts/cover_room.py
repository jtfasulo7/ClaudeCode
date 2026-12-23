"""Makes the empty blue bedroom behind every cover (public/brand/room.png) from the CoverPlate render plate-4.png: wall turned blue, viewer painted out row by row from the bed on either side. py -3.13 scripts/cover_room.py"""
from PIL import Image
import numpy as np
a = np.asarray(Image.open('public/brand/plate-4.png').convert('RGB')).astype(float)
hi = a.max(2, keepdims=True); sat = (hi - a.min(2, keepdims=True)) / np.maximum(hi, 1); k = np.clip((sat - .3) / .2, 0, 1) * np.clip((a[..., 1:2] - a[..., 2:3]) / 12, 0, 1) * (a[..., 1:2] > a[..., 0:1])
a = a * (1 - k) + hi * np.array([.11, .37, .97]) * 1.12 * k
for y in range(1384, 1920):
    x0 = int(np.interp(y, [1384, 1580, 1700, 1800, 1830, 1919], [345, 345, 330, 290, 200, 120])); x1 = 1079 - x0
    L, R = a[y, x0 - 14:x0].mean(0), a[y, x1 + 1:x1 + 15].mean(0); t = np.linspace(0, 1, x1 - x0 + 1)[:, None]; a[y, x0:x1 + 1] = L * (1 - t) + R * t
# the wall: matte like the profile picture. A rough plaster skin lit by the film, glowing round the picture and sinking into shadow at the edges
rng = np.random.default_rng(4); H, W = 1920, 1080
def noise(n): return np.asarray(Image.fromarray(rng.normal(0, 1, (H // n + 3, W // n + 3)).astype('float32')).resize((W + 2 * n, H + 2 * n), Image.BICUBIC))[n:n + H, n:n + W]
bump = sum(noise(n) * w for n, w in ((220, 7), (90, 2), (5, .16), (3, .16), (2, .14))); gy, gx = np.gradient(bump); Y, X = np.mgrid[0:H, 0:W].astype(float)
dx, dy = X - np.clip(X, 34, 1046), Y - np.clip(Y, 553, 1513); far = np.hypot(dx * 1.5, dy); glow = .62 * np.exp(-far / 330) + .5 * np.exp(-(((X - 540) / 620) ** 2 + ((Y - 420) / 420) ** 2)); side = np.sign(dy) * gy * 1.0 + (X - 540) / 540 * gx * .8 + gx * .25
lum = np.clip(glow * (1 + .5 * side + .014 * bump), 0, 1.3) + .05; lum *= np.clip(Y / 260, 0, 1) ** .8 * .75 + .25
wall = np.stack([20 * lum + 34 * lum ** 3, 84 * lum + 14 * lum ** 2, 205 * lum], 2)
m = k[..., 0].copy(); m[:1384] = 1; m[1384:1576, 330:750] = np.maximum(m[1384:1576, 330:750], m[1384:1576, 300:301]); m = m[..., None]; a = a * (1 - m) + wall * m
a += np.random.default_rng(1).normal(0, 3.2, a.shape[:2] + (1,))  # powdery grain, and no banding
Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save('public/brand/room.png')
