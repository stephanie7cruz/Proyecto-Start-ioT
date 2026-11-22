"""
Prepara para la web los modelos realistas descargados con descargar.py (configuración en modelos.json).

Uso (desde la raíz del repo):
    tools/blender/blender-4.5.16-windows-x64/blender.exe --background --python tools/modelos3d/preparar.py [-- carro casa …]

Por cada modelo: importa el glTF, aplica el esqueleto (personas y perros), une las mallas, lo gira para que el frente
mire a +X, lo lleva a su medida real y al suelo, reduce polígonos y texturas (máx. 1024 px, WebP) y exporta un .glb con
Draco a frontend/public/3d/. Los puntos de instalación (posición relativa en modelos.json) van a puntos.json en
coordenadas glTF, y los créditos de licencia a creditos.json (el visor los muestra).
"""
import json
import math
import os
import shutil
import sys

import bpy
from mathutils import Matrix, Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
FUENTES = os.path.join(AQUI, 'fuentes')
SALIDA = os.path.abspath(os.path.join(AQUI, '..', '..', 'frontend', 'public', '3d'))
CONFIG = json.load(open(os.path.join(AQUI, 'modelos.json'), encoding='utf-8'))


def caja(objs):
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return mn, mx


def importar(carpeta):
    """Importa un glTF y devuelve una sola malla con el esqueleto y las transformaciones aplicadas."""
    antes = set(bpy.data.objects)
    ruta = os.path.join(carpeta, 'scene.gltf')
    if not os.path.exists(ruta):
        ruta = next(os.path.join(r, f) for r, _, fs in os.walk(carpeta) for f in fs if f.endswith(('.gltf', '.glb')))
    bpy.ops.import_scene.gltf(filepath=ruta)
    nuevos = [o for o in bpy.data.objects if o not in antes]
    mallas = [o for o in nuevos if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in mallas:
        o.select_set(True)
    bpy.context.view_layer.objects.active = mallas[0]
    bpy.ops.object.convert(target='MESH')  # aplica esqueleto y modificadores
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    malla = bpy.context.active_object
    for o in nuevos:
        if o.name in bpy.data.objects and o != malla:
            bpy.data.objects.remove(o, do_unlink=True)
    return malla


def normalizar(malla, giro, largo, medida='largo'):
    malla.data.transform(Matrix.Rotation(math.radians(giro), 4, 'Z'))
    mn, mx = caja([malla])
    tam = (mx.z - mn.z) if medida == 'alto' else max(mx.x - mn.x, mx.y - mn.y)
    f = largo / tam
    malla.data.transform(Matrix.Scale(f, 4))
    mn, mx = caja([malla])
    malla.data.transform(Matrix.Translation((-(mn.x + mx.x) / 2, -(mn.y + mx.y) / 2, -mn.z)))
    malla.data.update()


def reducir(malla, caras):
    n = len(malla.data.polygons)
    if n > caras:
        d = malla.modifiers.new('reducir', 'DECIMATE')
        d.ratio = caras / n
        bpy.context.view_layer.objects.active = malla
        bpy.ops.object.modifier_apply(modifier='reducir')
    print('  caras', n, '→', len(malla.data.polygons))


def texturas(maximo=1024):
    for img in bpy.data.images:
        if img.size[0] > maximo or img.size[1] > maximo:
            f = maximo / max(img.size)
            img.scale(int(img.size[0] * f), int(img.size[1] * f))


def preparar(nombre, cfg, puntos):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    malla = importar(os.path.join(FUENTES, nombre))
    normalizar(malla, cfg.get('giro', 0), cfg['largo'], cfg.get('medida', 'largo'))
    mn, mx = caja([malla])  # los puntos se ubican sobre el cabezote, antes de sumar el remolque
    if cfg.get('remolque'):
        rem = importar(os.path.join(FUENTES, nombre + '_remolque'))
        normalizar(rem, cfg.get('giro_remolque', cfg.get('giro', 0)), 13.6)
        rmn, rmx = caja([rem])
        rem.data.transform(Matrix.Translation((mn.x + 1.6 - rmx.x, 0, 0)))
        bpy.ops.object.select_all(action='DESELECT')
        rem.select_set(True)
        malla.select_set(True)
        bpy.context.view_layer.objects.active = malla
        bpy.ops.object.join()
        malla = bpy.context.active_object
    reducir(malla, cfg.get('caras', 200000))
    texturas()
    puntos[nombre] = {}
    for k, (fx, fy, fz) in cfg['puntos'].items():
        p = Vector((mn.x + fx * (mx.x - mn.x), mn.y + fy * (mx.y - mn.y), mn.z + fz * (mx.z - mn.z)))
        puntos[nombre][k] = [round(p.x, 3), round(p.z, 3), round(-p.y, 3)]  # glTF: Y arriba
    malla.name = nombre
    bpy.ops.object.select_all(action='DESELECT')
    malla.select_set(True)
    ruta = os.path.join(SALIDA, nombre + '.glb')
    bpy.ops.export_scene.gltf(
        filepath=ruta, export_format='GLB', use_selection=True, export_image_format='WEBP',
        export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
    )
    print('exportado', nombre, os.path.getsize(ruta) // 1024, 'KB')


def main():
    pedidos = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [k for k in CONFIG if not k.startswith('_')]
    ruta_puntos = os.path.join(SALIDA, 'puntos.json')
    puntos = json.load(open(ruta_puntos, encoding='utf-8')) if os.path.exists(ruta_puntos) else {}
    for nombre in pedidos:
        cfg = CONFIG[nombre]
        if 'copia_de' in cfg:
            continue
        if not os.path.isdir(os.path.join(FUENTES, nombre)):
            print('falta descargar', nombre)
            continue
        preparar(nombre, cfg, puntos)
    for nombre in pedidos:
        base = CONFIG[nombre].get('copia_de')
        if base and base in puntos:
            shutil.copyfile(os.path.join(SALIDA, base + '.glb'), os.path.join(SALIDA, nombre + '.glb'))
            puntos[nombre] = puntos[base]
    json.dump(puntos, open(ruta_puntos, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    creditos = os.path.join(FUENTES, 'creditos.json')
    if os.path.exists(creditos):
        shutil.copyfile(creditos, os.path.join(SALIDA, 'creditos.json'))
    print('listo')


if __name__ == '__main__':
    main()
