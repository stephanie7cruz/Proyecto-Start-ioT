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
    for o in objs:
        o.data.update()
    bpy.context.view_layer.update()  # sin esto la caja de medidas queda la de antes del giro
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
    # Fuera los pisos de exhibición: planos casi sin alto y mucho más grandes que el resto del modelo.
    def medidas(o):
        pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
        return [max(q[i] for q in pts) - min(q[i] for q in pts) for i in range(3)]
    tams = sorted(max(medidas(o)) for o in mallas)
    mediana = tams[len(tams) // 2] if tams else 1
    for o in list(mallas):
        d = medidas(o)
        if d[2] < 0.01 * max(d) and max(d) > 4 * mediana and len(o.data.polygons) < 200:
            print('  quito piso', o.name)
            mallas.remove(o)
            bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in mallas:
        o.select_set(True)
    bpy.context.view_layer.objects.active = mallas[0]
    bpy.ops.object.convert(target='MESH')  # aplica esqueleto y modificadores (puede reemplazar los objetos)
    mallas = [o for o in bpy.context.selected_objects if o.type == 'MESH']
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.context.view_layer.objects.active = mallas[0]
    bpy.ops.object.join()
    malla = bpy.context.active_object
    nombre = malla.name
    # Fuera esqueletos, vacíos, cámaras y luces del archivo original (solo queda la malla unida).
    for o in list(bpy.data.objects):
        if o.name != nombre and o.type != 'MESH' or (o.type == 'MESH' and o.name != nombre and o.name not in {x.name for x in antes}):
            bpy.data.objects.remove(o, do_unlink=True)
    return bpy.data.objects[nombre]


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
        # Las normales originales ya no corresponden a la malla reducida (manchas claras): se recalculan por ángulo.
        bpy.ops.object.select_all(action='DESELECT')
        malla.select_set(True)
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
    print('  caras', n, '→', len(malla.data.polygons))


def texturas(maximo=1024):
    for img in bpy.data.images:
        if not img.has_data:
            try:
                img.reload()  # duplicados «.001» que el importador deja sin cargar: si no, no se pueden exportar
            except Exception:
                pass
        if not img.has_data or img.size[0] == 0:
            continue
        if img.size[0] > maximo or img.size[1] > maximo:
            f = maximo / max(img.size)
            img.scale(int(img.size[0] * f), int(img.size[1] * f))
        try:
            img.pack()  # el exportador usa los píxeles reducidos, no el archivo original
        except Exception as e:
            print('  sin empacar', img.name, e)


def exportar(ruta):
    bpy.ops.export_scene.gltf(
        filepath=ruta, export_format='GLB', use_selection=True, export_image_format='WEBP',
        export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
    )


def aligerar(ruta, maximo):
    """Segundo paso sobre el .glb exportado: sus imágenes ya vienen empaquetadas, así que aquí sí se reducen.
    También se quitan las texturas de brillo (specular), que el exportador genera a resolución completa."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=ruta)
    for m in bpy.data.materials:
        if not m.use_nodes:
            continue
        nodos = m.node_tree
        for n in nodos.nodes:
            if n.type == 'BSDF_PRINCIPLED':
                for nombre in ('Specular IOR Level', 'Specular Tint'):
                    for l in list(n.inputs[nombre].links):
                        nodos.links.remove(l)
                n.inputs['Specular IOR Level'].default_value = 0.5
    for img in bpy.data.images:
        if img.size[0] > maximo or img.size[1] > maximo:
            f = maximo / max(img.size)
            img.scale(max(1, int(img.size[0] * f)), max(1, int(img.size[1] * f)))
            img.pack()
    bpy.ops.object.select_all(action='SELECT')
    exportar(ruta)


def abrir(malla):
    """Casa de muñecas: quita el techo y las dos paredes que miran a la cámara (+X y −Y) para ver el interior.
    Solo caras grandes pegadas al borde de la caja: los muebles quedan intactos."""
    import bmesh
    mn, mx = caja([malla])
    bm = bmesh.new()
    bm.from_mesh(malla.data)
    borrar = []
    for f in bm.faces:
        c = f.calc_center_median()
        if f.calc_area() < 0.3:
            continue
        if c.z > mx.z - 0.25 or c.x > mx.x - 0.25 or c.y < mn.y + 0.25:
            borrar.append(f)
    bmesh.ops.delete(bm, geom=borrar, context='FACES')
    bm.to_mesh(malla.data)
    bm.free()
    malla.data.update()
    print('  abierto: caras quitadas', len(borrar))


def preparar(nombre, cfg, puntos):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    malla = importar(os.path.join(FUENTES, nombre))
    normalizar(malla, cfg.get('giro', 0), cfg['largo'], cfg.get('medida', 'largo'))
    if cfg.get('abrir'):
        abrir(malla)
    mn, mx = caja([malla])  # los puntos se ubican sobre el cabezote, antes de sumar el remolque
    if cfg.get('remolque'):
        rem = importar(os.path.join(FUENTES, nombre + '_remolque'))
        normalizar(rem, cfg.get('giro_remolque', cfg.get('giro', 0)), 13.6)
        rmn, rmx = caja([rem])
        print('  cabezote x', round(mn.x, 2), round(mx.x, 2), 'remolque x', round(rmn.x, 2), round(rmx.x, 2))
        rem.data.transform(Matrix.Translation((mn.x + 1.6 - rmx.x, 0, 0)))
        bpy.ops.object.select_all(action='DESELECT')
        rem.select_set(True)
        malla.select_set(True)
        bpy.context.view_layer.objects.active = malla
        bpy.ops.object.join()
        malla = bpy.context.active_object
    reducir(malla, cfg.get('caras', 200000))
    texturas(cfg.get('textura', 1024))
    puntos[nombre] = {}
    for k, (fx, fy, fz) in cfg['puntos'].items():
        p = Vector((mn.x + fx * (mx.x - mn.x), mn.y + fy * (mx.y - mn.y), mn.z + fz * (mx.z - mn.z)))
        puntos[nombre][k] = [round(p.x, 3), round(p.z, 3), round(-p.y, 3)]  # glTF: Y arriba
    malla.name = nombre
    bpy.ops.object.select_all(action='DESELECT')
    malla.select_set(True)
    ruta = os.path.join(SALIDA, nombre + '.glb')
    exportar(ruta)
    aligerar(ruta, cfg.get('textura', 1024))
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
