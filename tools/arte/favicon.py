"""Favicon de Start: la estrella (barrido corto) en blanco sobre un cuadrado azul noche. SVG + PNG + ICO."""
from PIL import Image, ImageDraw
import os
OUT = r'C:/Users/Thinkpad/Documents/ING Cristian Mosquera/Dropshoping/Proyecto-Start-ioT/frontend/public'
PIEZAS = [
    [(180,3),(218,131),(194,131),(180,88),(166,131),(142,131)],
    [(2,151),(440,151),(300,179),(78,180),(247,319),(230,259),(256,259),(289,384)],
    [(104,261),(124,276),(112,318),(146,293),(164,307),(69,384)],
]
L = 490; DX = (L - 438) / 2 - 2; DY = (L - 381) / 2 - 3
FONDO = '#04050b'; ESTRELLA = '#f4f7ff'
d = ' '.join('M' + ' L'.join(f'{x+DX:.0f} {y+DY:.0f}' for x, y in p) + ' Z' for p in PIEZAS)
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {L} {L}">
  <rect width="{L}" height="{L}" rx="104" fill="{FONDO}"/>
  <path d="{d}" fill="{ESTRELLA}" stroke="{ESTRELLA}" stroke-width="10" stroke-linejoin="round"/>
</svg>
'''
open(os.path.join(OUT, 'favicon.svg'), 'w', encoding='utf-8', newline='\n').write(svg)

def raster(tam, grosor=10):
    s = 4 * tam / L  # supermuestreo 4x
    im = Image.new('RGBA', (4 * tam, 4 * tam), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    dr.rounded_rectangle([0, 0, 4 * tam - 1, 4 * tam - 1], radius=104 * s, fill=FONDO)
    for p in PIEZAS:
        pts = [((x + DX) * s, (y + DY) * s) for x, y in p]
        dr.polygon(pts, fill=ESTRELLA)
        dr.line(pts + [pts[0]], fill=ESTRELLA, width=max(1, round(grosor * s)), joint='curve')
    return im.resize((tam, tam), Image.LANCZOS)

raster(180).save(os.path.join(OUT, 'apple-touch-icon.png'))
raster(512).save(os.path.join(OUT, 'icon-512.png'))
base = raster(256, grosor=18)
base.save(os.path.join(OUT, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
print('ok')
