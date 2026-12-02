# Converts the designer's images (<date>-<n>.png or .jpg) into the diary's photos: public/photos/<date>-<n>.webp,
# 1200 px wide, under about 250 KB; then node tools/key-photos.js names each one <date>-<n>-<key>.webp.
# Usage: python3 -I tools/convert-photos.py <folder with the images>
import os
import re
import sys

from PIL import Image

src = sys.argv[1]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
out = os.path.join(root, 'public', 'photos')
os.makedirs(out, exist_ok=True)
for name in sorted(os.listdir(src)):
    m = re.match(r'^(\d{4}-\d{2}-\d{2}-\d)\.(png|jpe?g|webp)$', name)
    if not m:
        continue
    img = Image.open(os.path.join(src, name)).convert('RGB')
    if img.width > 1200:
        img = img.resize((1200, round(img.height * 1200 / img.width)), Image.LANCZOS)
    dest = os.path.join(out, m.group(1) + '.webp')
    for q in (80, 72, 64, 56, 48):
        img.save(dest, 'WEBP', quality=q, method=6)
        if os.path.getsize(dest) <= 250_000:
            break
    print(f'{m.group(1)}.webp {img.width}x{img.height} {os.path.getsize(dest) // 1024} KB')
