"""Ilustraciones SVG por categoría (frontend/public/categorias/<cat>.svg): se usan mientras el producto no tiene foto.
Estilo 2030: vidrio oscuro, halo de la marca, equipo dibujado con trazo de luz. Uso: python tools/arte/categorias.py"""
import os

SALIDA = os.path.join(os.path.dirname(__file__), '..', '..', 'frontend', 'public', 'categorias')

# Cada equipo en un lienzo de 200×200 centrado en (100,100); trazo cian con brillo.
GLIFOS = {
    'gps': '''<path d="M100 44c-22 0-38 17-38 38 0 28 38 70 38 70s38-42 38-70c0-21-16-38-38-38z"/>
      <circle cx="100" cy="82" r="13"/><path d="M64 156c10 6 22 8 36 8s26-2 36-8" class="t"/>
      <path d="M46 70a58 58 0 0 1 16-30M154 70a58 58 0 0 0-16-30" class="t"/>''',
    'camara': '''<rect x="52" y="70" width="84" height="52" rx="14"/><circle cx="94" cy="96" r="16"/><circle cx="94" cy="96" r="6" class="f"/>
      <path d="M136 84l22-12v48l-22-12z"/><path d="M86 122v20h-22M114 122v20" class="t"/><circle cx="124" cy="80" r="2.5" class="r"/>''',
    'teleportero': '''<rect x="66" y="40" width="68" height="120" rx="16"/><rect x="78" y="54" width="44" height="34" rx="6"/>
      <circle cx="100" cy="71" r="7" class="t"/><circle cx="100" cy="122" r="14"/><path d="M92 146h16" class="t"/>''',
    'cerradura': '''<rect x="62" y="88" width="76" height="66" rx="14"/><path d="M78 88V70a22 22 0 0 1 44 0v18"/>
      <path d="M100 112v18" /><circle cx="100" cy="110" r="7" class="f"/><path d="M84 142c10-6 22-6 32 0" class="t"/>''',
    'alarma': '''<path d="M70 132V98a30 30 0 0 1 60 0v34z"/><path d="M58 132h84v14H58z"/><path d="M92 74V62h16v12" class="t"/>
      <path d="M48 84l-14-8M152 84l14-8M44 108H28M156 108h16" class="r"/>''',
    'sensor': '''<circle cx="100" cy="104" r="20"/><circle cx="100" cy="104" r="7" class="f"/>
      <path d="M72 76a40 40 0 0 1 56 0M60 62a58 58 0 0 1 80 0" class="t"/><path d="M84 140h32" />''',
    'ia': '''<path d="M70 60h60l10 70a40 26 0 0 1-80 0z"/><ellipse cx="100" cy="60" rx="30" ry="9"/>
      <path d="M76 124c8 8 40 8 48 0" class="r"/><circle cx="100" cy="94" r="10" class="t"/>''',
    'accesorio': '''<rect x="46" y="96" width="108" height="34" rx="14"/><path d="M62 96l14-26h48l14 26"/>
      <circle cx="72" cy="132" r="11" class="f"/><circle cx="128" cy="132" r="11" class="f"/><path d="M88 84h24" class="t"/>''',
    'mas': '''<rect x="56" y="56" width="88" height="88" rx="18"/><path d="M100 78v44M78 100h44" class="t"/>
      <path d="M56 84h88M84 56v88" class="r"/>''',
}

PLANTILLA = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="{nombre}">
  <defs>
    <radialGradient id="halo" cx="50%" cy="46%" r="60%"><stop offset="0" stop-color="#1fc4cf" stop-opacity=".55"/><stop offset=".55" stop-color="#6b3fa0" stop-opacity=".25"/><stop offset="1" stop-color="#0b1026" stop-opacity="0"/></radialGradient>
    <linearGradient id="fondo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#121a3a"/><stop offset="1" stop-color="#060914"/></linearGradient>
    <filter id="luz" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <pattern id="reja" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0v20" fill="none" stroke="#1fc4cf" stroke-opacity=".07"/></pattern>
  </defs>
  <rect width="200" height="200" rx="28" fill="url(#fondo)"/>
  <rect width="200" height="200" rx="28" fill="url(#reja)"/>
  <circle cx="100" cy="96" r="92" fill="url(#halo)"/>
  <ellipse cx="100" cy="170" rx="58" ry="7" fill="#1fc4cf" opacity=".18"/>
  <g fill="none" stroke="#bff6fa" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" filter="url(#luz)">
    <style>.t{{stroke:#1fc4cf}}.r{{stroke:#b79be0}}.f{{fill:#1fc4cf;stroke:none}}</style>
    {glifo}
  </g>
  <rect x="1" y="1" width="198" height="198" rx="27" fill="none" stroke="#ffffff" stroke-opacity=".08"/>
</svg>
'''

NOMBRES = {'gps': 'Rastreador GPS', 'camara': 'Cámara', 'teleportero': 'Timbre y teleportero', 'cerradura': 'Cerradura',
           'alarma': 'Alarma', 'sensor': 'Sensor y luz', 'ia': 'Hogar inteligente', 'accesorio': 'Accesorio', 'mas': 'Producto'}

os.makedirs(SALIDA, exist_ok=True)
for k, g in GLIFOS.items():
    with open(os.path.join(SALIDA, k + '.svg'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(PLANTILLA.format(nombre=NOMBRES[k], glifo=g))
print('listas', len(GLIFOS))
