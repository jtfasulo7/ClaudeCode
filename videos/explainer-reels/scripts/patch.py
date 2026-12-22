"""Swap redrawn frames (out/<reel>/patch/<frame>.png, from patch.mjs) into out/<reel>/stems/footage.mp4: py -3.13 scripts/patch.py <reel>"""
import os, subprocess, sys
from pathlib import Path
out = Path('out') / sys.argv[1]; src = out / 'stems/footage.mp4'; new = out / 'stems/footage-new.mp4'; W, H = 1080, 1920; size = W * H * 3 // 2
yuv = ['-f', 'rawvideo', '-pix_fmt', 'yuvj420p']
swap = {int(p.stem): subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-vf', f'scale={W}:{H}:out_color_matrix=bt601:out_range=pc', *yuv, '-'], capture_output=True, check=True).stdout for p in (out / 'patch').glob('*.png')}
assert swap and all(len(v) == size for v in swap.values())
read = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', src, *yuv, '-'], stdout=subprocess.PIPE)
write = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', *yuv, '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-c:v', 'libx264', '-crf', '13', '-preset', 'veryfast', '-colorspace', 'bt470bg', '-color_range', 'pc', new], stdin=subprocess.PIPE)
n = 0
while len(f := read.stdout.read(size)) == size:
    if n in swap:
        g = swap[n][:W * H]; print(n, 'brightness', round(sum(f[:W * H:997]) / len(f[:W * H:997]), 1), '->', round(sum(g[::997]) / len(g[::997]), 1))
    write.stdin.write(swap.get(n, f)); n += 1
write.stdin.close(); assert write.wait() == 0 and n > max(swap); os.replace(new, src); print(n, 'frames,', len(swap), 'swapped')
