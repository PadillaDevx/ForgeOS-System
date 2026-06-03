#!/usr/bin/env python3
"""Regenera icon.png/icon.icns ajustando el contenido al canvas (macOS lo muestra muy pequeño si hay mucho transparente alrededor)."""
import os
import shutil
import subprocess
import sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'icon', '_backup', 'icon-original.png')
OUT_PNG_BUILD = os.path.join(ROOT, 'build', 'icon.png')
OUT_PNG_ICON = os.path.join(ROOT, 'icon', 'icon.png')
OUT_ICNS_BUILD = os.path.join(ROOT, 'build', 'icon.icns')
OUT_ICNS_ICON = os.path.join(ROOT, 'icon', 'icon.icns')

CANVAS = 1024
PADDING = 24  # margen pequeño; macOS aplica su propio gap visual

def main():
    img = Image.open(SRC).convert('RGBA')
    # Ignora píxeles con alpha bajo (sombras) para que el bbox sea el cuerpo opaco
    alpha = img.split()[3]
    mask = alpha.point(lambda a: 255 if a > 160 else 0)
    bbox = mask.getbbox() or img.getbbox()
    if not bbox:
        print('Imagen vacía', file=sys.stderr); sys.exit(1)
    cropped = img.crop(bbox)
    cw, ch = cropped.size
    target = CANVAS - 2 * PADDING
    scale = min(target / cw, target / ch)
    nw, nh = int(round(cw * scale)), int(round(ch * scale))
    resized = cropped.resize((nw, nh), Image.LANCZOS)
    canvas = Image.new('RGBA', (CANVAS, CANVAS), (0, 0, 0, 0))
    canvas.paste(resized, ((CANVAS - nw) // 2, (CANVAS - nh) // 2), resized)
    canvas.save(OUT_PNG_BUILD, 'PNG')
    shutil.copy2(OUT_PNG_BUILD, OUT_PNG_ICON)
    print(f'PNG escrito ({CANVAS}x{CANVAS}, contenido {nw}x{nh})')

    # Genera .iconset y convierte con iconutil
    iconset = os.path.join(ROOT, 'build', 'icon.iconset')
    if os.path.exists(iconset):
        shutil.rmtree(iconset)
    os.makedirs(iconset)
    sizes = [
        (16, 'icon_16x16.png'),
        (32, 'icon_16x16@2x.png'),
        (32, 'icon_32x32.png'),
        (64, 'icon_32x32@2x.png'),
        (128, 'icon_128x128.png'),
        (256, 'icon_128x128@2x.png'),
        (256, 'icon_256x256.png'),
        (512, 'icon_256x256@2x.png'),
        (512, 'icon_512x512.png'),
        (1024, 'icon_512x512@2x.png'),
    ]
    for size, name in sizes:
        canvas.resize((size, size), Image.LANCZOS).save(os.path.join(iconset, name), 'PNG')
    subprocess.run(['iconutil', '-c', 'icns', iconset, '-o', OUT_ICNS_BUILD], check=True)
    shutil.copy2(OUT_ICNS_BUILD, OUT_ICNS_ICON)
    shutil.rmtree(iconset)
    print('ICNS escrito')

if __name__ == '__main__':
    main()
