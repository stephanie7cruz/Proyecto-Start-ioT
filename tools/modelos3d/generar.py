"""
Modelos 3D de «Crea tu escudo de seguridad» (Start IoT), generados por código en Blender.

Uso (desde la raíz del repo):
    tools/blender/blender-4.5.16-windows-x64/blender.exe --background --python tools/modelos3d/generar.py

Salida: frontend/public/3d/<modelo>.glb y frontend/public/3d/puntos.json.
Cada modelo lleva puntos de instalación con nombre (gps, microfono, bateria, sos, llantas, parabrisas, cabina,
bolsillo, collar…). puntos.json guarda su posición en coordenadas glTF (Y arriba, metros) para los hotspots de
<model-viewer>. Estilo: limpio y estilizado (no fotorrealista), en los colores neutros de la marca.
"""
import json
import math
import os

import bmesh
import bpy
from mathutils import Vector

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SALIDA = os.path.join(RAIZ, 'frontend', 'public', '3d')
os.makedirs(SALIDA, exist_ok=True)


# ── Escena y materiales ──────────────────────────────────────────────

def limpiar():
    bpy.ops.wm.read_factory_settings(use_empty=True)


MATS = {}


def mat(nombre, color, metal=0.0, rugo=0.5, coat=0.0):
    if nombre in MATS:
        return MATS[nombre]
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rugo
    if coat:
        b.inputs['Coat Weight'].default_value = coat
    MATS[nombre] = m
    return m


def srgb(h):
    """Hex sRGB → lineal (lo que espera Blender)."""
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def materiales():
    MATS.clear()
    return {
        'pintura_marino': mat('pintura_marino', srgb('#1d2b5c'), 0.6, 0.28, 1.0),
        'pintura_blanca': mat('pintura_blanca', srgb('#eef1f5'), 0.1, 0.32, 0.8),
        'pintura_amarilla': mat('pintura_amarilla', srgb('#f2b705'), 0.2, 0.35, 0.6),
        'vidrio': mat('vidrio', srgb('#0f1726'), 0.3, 0.06),
        'llanta': mat('llanta', srgb('#16181c'), 0.0, 0.85),
        'rin': mat('rin', srgb('#b9c0c9'), 1.0, 0.25),
        'plastico': mat('plastico', srgb('#22262d'), 0.0, 0.6),
        'luz': mat('luz', srgb('#f4f7fb'), 0.0, 0.1),
        'stop': mat('stop', srgb('#c8102e'), 0.0, 0.25),
        'acento': mat('acento', srgb('#1fc4cf'), 0.2, 0.3),
        'piel': mat('piel', srgb('#b98a6a'), 0.0, 0.6),
        'ropa': mat('ropa', srgb('#2a6a9c'), 0.0, 0.8),
        'jean': mat('jean', srgb('#1f2a44'), 0.0, 0.85),
        'perro': mat('perro', srgb('#c98d4f'), 0.0, 0.8),
        'collar': mat('collar', srgb('#6b3fa0'), 0.1, 0.4),
        'metal': mat('metal', srgb('#6b7280'), 0.9, 0.35),
    }


# ── Primitivas ──────────────────────────────────────────────────────

def suavizar(obj, bisel=0.03, segmentos=3):
    if bisel:
        mod = obj.modifiers.new('bisel', 'BEVEL')
        mod.width = bisel
        mod.segments = segmentos
        mod.limit_method = 'ANGLE'
    obj.modifiers.new('normales', 'WEIGHTED_NORMAL')
    for p in obj.data.polygons:
        p.use_smooth = True


def perfil(nombre, puntos, ancho, material, y0=0.0, bisel=0.04, estrecha=None):
    """Extruye un perfil lateral (x adelante, z arriba) a lo ancho (eje y), centrado en y0.
    estrecha=(z_desde, factor): los vértices por encima de z_desde se acercan al centro (techo más angosto)."""
    m = bpy.data.meshes.new(nombre)
    bm = bmesh.new()
    vs = [bm.verts.new((x, y0 - ancho / 2, z)) for x, z in puntos]
    cara = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[cara])
    movidos = [e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=movidos, vec=(0, ancho, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(m)
    bm.free()
    if estrecha:
        z0, f = estrecha
        zmax = max(z for _, z in puntos)
        for v in m.vertices:
            if v.co.z > z0:
                t = (v.co.z - z0) / max(zmax - z0, 1e-6)
                v.co.y = y0 + (v.co.y - y0) * (1 - (1 - f) * t)
    o = bpy.data.objects.new(nombre, m)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(material)
    suavizar(o, bisel)
    return o


def arco(M, x, y, radio):
    """Moldura negra del paso de rueda (media dona)."""
    lado = 1 if y > 0 else -1
    bpy.ops.mesh.primitive_torus_add(location=(x, y, radio), major_radius=radio + 0.07, minor_radius=0.05,
                                     rotation=(math.pi / 2, 0, 0), major_segments=48, minor_segments=10)
    o = bpy.context.active_object
    o.name = 'arco'
    bm = bmesh.new()
    bm.from_mesh(o.data)
    borrar = [v for v in bm.verts if v.co.y < 0.0]  # local y = arriba en el mundo: queda la mitad superior
    bmesh.ops.delete(bm, geom=borrar, context='VERTS')
    bm.to_mesh(o.data)
    bm.free()
    o.data.materials.append(M['plastico'])
    for pol in o.data.polygons:
        pol.use_smooth = True
    return o


def caja(nombre, centro, medidas, material, bisel=0.03):
    bpy.ops.mesh.primitive_cube_add(location=centro)
    o = bpy.context.active_object
    o.name = nombre
    o.scale = (medidas[0] / 2, medidas[1] / 2, medidas[2] / 2)
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(material)
    suavizar(o, bisel)
    return o


def cilindro(nombre, centro, radio, largo, material, eje='y', vertices=40, bisel=0.01):
    rot = {'x': (0, math.pi / 2, 0), 'y': (math.pi / 2, 0, 0), 'z': (0, 0, 0)}[eje]
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radio, depth=largo, location=centro, rotation=rot)
    o = bpy.context.active_object
    o.name = nombre
    o.data.materials.append(material)
    suavizar(o, bisel, 2)
    return o


def esfera(nombre, centro, radio, material, escala=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=radio, location=centro)
    o = bpy.context.active_object
    o.name = nombre
    o.scale = escala
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(material)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def rueda(M, x, y, radio, ancho, doble=False):
    lado = 1 if y > 0 else -1
    cilindro('llanta', (x, y, radio), radio, ancho, M['llanta'], bisel=ancho * 0.25)
    cilindro('rin', (x, y + lado * ancho * 0.18, radio), radio * 0.62, ancho * 0.7, M['rin'], vertices=40, bisel=0.008)
    cilindro('cubo', (x, y + lado * ancho * 0.5, radio), radio * 0.18, 0.02, M['metal'], vertices=16)
    if doble:
        cilindro('llanta2', (x, y - lado * ancho * 1.05, radio), radio, ancho, M['llanta'], bisel=ancho * 0.25)


def vidrio_lateral(puntos, y, M, grosor=0.012):
    """Ventanas: un polígono (x, z) a cada lado del vehículo."""
    for s in (1, -1):
        m = bpy.data.meshes.new('ventana')
        bm = bmesh.new()
        vs = [bm.verts.new((x, s * y, z)) for x, z in puntos]
        bm.faces.new(vs if s > 0 else list(reversed(vs)))
        bm.to_mesh(m)
        bm.free()
        o = bpy.data.objects.new('ventana', m)
        bpy.context.collection.objects.link(o)
        o.data.materials.append(M['vidrio'])
        sol = o.modifiers.new('grosor', 'SOLIDIFY')
        sol.thickness = grosor


PUNTOS = {}


def punto(modelo, nombre, loc):
    """Punto de instalación: empty en Blender y posición glTF (x, z, -y) en puntos.json."""
    e = bpy.data.objects.new('punto_' + nombre, None)
    e.location = loc
    bpy.context.collection.objects.link(e)
    PUNTOS.setdefault(modelo, {})[nombre] = [round(loc[0], 3), round(loc[2], 3), round(-loc[1], 3)]


def exportar(modelo):
    ruta = os.path.join(SALIDA, modelo + '.glb')
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(
        filepath=ruta, export_format='GLB', use_selection=True, export_apply=True,
        export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6,
    )
    print('exportado', ruta, os.path.getsize(ruta) // 1024, 'KB')


# ── Modelos ─────────────────────────────────────────────────────────

def carro():
    """Camioneta SUV (tipo Mazda CX-30 / Duster): 4,4 m."""
    limpiar()
    M = materiales()
    ancho = 1.82
    # Carrocería baja (hasta la línea de cintura) y cabina de vidrio más angosta encima.
    perfil('carroceria', [(-2.2, 0.4), (2.22, 0.4), (2.28, 0.6), (2.2, 0.86), (1.25, 1.02), (-2.15, 1.04), (-2.26, 0.85)],
           ancho, M['pintura_marino'], bisel=0.12, estrecha=(0.8, 0.94))
    perfil('cabina_vidrio', [(1.22, 1.0), (0.38, 1.47), (-1.5, 1.5), (-2.06, 1.04)], ancho - 0.1, M['vidrio'],
           bisel=0.06, estrecha=(1.0, 0.8))
    perfil('techo', [(0.32, 1.47), (-1.52, 1.5), (-1.56, 1.57), (0.28, 1.54)], ancho - 0.26, M['pintura_marino'],
           bisel=0.05, estrecha=(1.45, 0.9))
    for s_ in (1, -1):
        # Moldura inferior y espejos.
        caja('moldura', (0, s_ * 0.9, 0.48), (3.2, 0.04, 0.14), M['plastico'], 0.02)
        caja('espejo', (1.08, s_ * 0.98, 1.1), (0.16, 0.14, 0.1), M['pintura_marino'], 0.035)
        # Faros LED delgados y stops.
        caja('faro', (2.2, s_ * 0.6, 0.84), (0.06, 0.42, 0.06), M['luz'], 0.02)
        caja('stop', (-2.24, s_ * 0.62, 0.98), (0.04, 0.38, 0.07), M['stop'], 0.015)
    caja('parrilla', (2.27, 0, 0.66), (0.05, 0.9, 0.18), M['plastico'], 0.03)
    caja('defensa_del', (2.22, 0, 0.47), (0.16, ancho - 0.12, 0.14), M['plastico'], 0.04)
    caja('defensa_tra', (-2.22, 0, 0.5), (0.12, ancho - 0.12, 0.16), M['plastico'], 0.04)
    for x in (1.38, -1.36):
        for y in (0.83, -0.83):
            rueda(M, x, y, 0.37, 0.25)
            arco(M, x, y * 1.08, 0.37)
    # Puntos de instalación.
    punto('carro', 'gps', (0.95, 0, 0.92))           # bajo el tablero, al centro
    punto('carro', 'microfono', (0.25, 0, 1.45))     # junto al retrovisor interior
    punto('carro', 'bateria', (1.85, 0.5, 0.9))      # bajo el capó, en la batería
    punto('carro', 'sos', (0.1, -0.62, 0.95))        # junto al asiento del conductor
    punto('carro', 'obd', (1.0, -0.7, 0.55))         # puerto OBD, bajo el volante
    exportar('carro')


def moto():
    """Moto naked (tipo Pulsar NS): 2 m."""
    limpiar()
    M = materiales()
    rueda(M, 0.68, 0, 0.31, 0.13)
    rueda(M, -0.68, 0, 0.31, 0.15)
    perfil('tanque', [(0.42, 0.78), (0.1, 0.92), (-0.25, 0.86), (-0.3, 0.7), (0.3, 0.62)], 0.34, M['pintura_marino'], bisel=0.06)
    perfil('asiento', [(-0.22, 0.82), (-0.75, 0.9), (-0.8, 0.84), (-0.25, 0.74)], 0.26, M['plastico'], bisel=0.04)
    perfil('cola', [(-0.6, 0.84), (-0.95, 0.96), (-0.98, 0.9), (-0.65, 0.74)], 0.18, M['pintura_marino'], bisel=0.03)
    perfil('motor', [(0.25, 0.6), (-0.2, 0.62), (-0.25, 0.32), (0.2, 0.28)], 0.3, M['metal'], bisel=0.04)
    perfil('chasis', [(0.5, 0.86), (0.42, 0.8), (-0.62, 0.36), (-0.55, 0.32)], 0.08, M['plastico'], bisel=0.01)
    for s in (1, -1):
        cilindro('horquilla', (0.58, s * 0.09, 0.64), 0.028, 0.7, M['rin'], eje='z', vertices=16)
        bpy.context.active_object.rotation_euler = (0, -0.38, 0)
    perfil('guardabarros', [(0.86, 0.66), (0.62, 0.72), (0.5, 0.62), (0.56, 0.6), (0.82, 0.62)], 0.14, M['pintura_marino'], bisel=0.02)
    perfil('radiador', [(0.36, 0.62), (0.3, 0.5), (0.22, 0.5), (0.26, 0.64)], 0.36, M['plastico'], bisel=0.02)
    cilindro('manubrio', (0.48, 0, 1.02), 0.016, 0.72, M['plastico'], eje='y', vertices=12)
    caja('farola', (0.68, 0, 0.92), (0.1, 0.16, 0.14), M['luz'], 0.03)
    cilindro('exosto', (-0.35, -0.18, 0.4), 0.05, 0.5, M['rin'], eje='x', vertices=20)
    punto('moto', 'gps', (-0.45, 0, 0.78))       # bajo el asiento
    punto('moto', 'bateria', (-0.2, 0.12, 0.6))   # en la batería
    exportar('moto')


def camion(modelo='camion'):
    """Camión de reparto (tipo Chevrolet NHR) con furgón: 6 m."""
    limpiar()
    M = materiales()
    ancho = 1.9
    perfil('cabina', [(3.0, 0.62), (3.05, 1.2), (2.85, 2.25), (1.65, 2.3), (1.6, 0.62)], ancho, M['pintura_blanca'], bisel=0.08)
    perfil('parabrisas', [(3.06, 1.32), (2.9, 2.12), (2.86, 2.12), (3.02, 1.32)], ancho - 0.2, M['vidrio'], bisel=0.0)
    vidrio_lateral([(2.82, 1.4), (2.72, 2.1), (2.0, 2.12), (2.0, 1.4)], ancho / 2 + 0.004, M)
    caja('furgon', (-0.65, 0, 1.75), (4.4, 2.1, 2.2), M['pintura_blanca'], 0.04)
    caja('franja', (-0.65, 0, 1.0), (4.42, 2.12, 0.12), M['acento'], 0.01)
    caja('chasis', (0.6, 0, 0.55), (5.6, 0.9, 0.2), M['plastico'], 0.02)
    caja('defensa', (3.05, 0, 0.62), (0.16, ancho, 0.22), M['plastico'])
    for s in (1, -1):
        caja('faro', (3.06, s * 0.68, 0.98), (0.06, 0.32, 0.16), M['luz'], 0.02)
        caja('espejo', (2.95, s * 1.1, 1.75), (0.06, 0.08, 0.32), M['plastico'], 0.02)
    for y in (0.78, -0.78):
        rueda(M, 2.35, y, 0.4, 0.26)
        rueda(M, -1.6, y, 0.4, 0.24, doble=True)
    punto(modelo, 'gps', (2.6, 0, 1.25))
    punto(modelo, 'microfono', (2.2, 0, 2.15))
    punto(modelo, 'bateria', (1.9, 0.6, 0.62))
    punto(modelo, 'sos', (2.55, -0.4, 1.15))
    punto(modelo, 'llantas', (-1.6, 0.95, 0.4))
    punto(modelo, 'parabrisas', (2.95, 0, 2.0))
    punto(modelo, 'cabina', (2.0, 0, 2.15))
    exportar(modelo)


def carga():
    """Tractocamión con remolque: 15 m."""
    limpiar()
    M = materiales()
    ancho = 2.4
    perfil('tracto', [(7.4, 0.8), (7.5, 1.6), (6.9, 1.85), (6.3, 3.2), (4.9, 3.3), (4.8, 0.8)], ancho, M['pintura_amarilla'], bisel=0.1)
    perfil('parabrisas', [(6.32, 2.3), (6.05, 3.1), (6.0, 3.1), (6.27, 2.3)], ancho - 0.3, M['vidrio'], bisel=0.0)
    vidrio_lateral([(6.2, 2.3), (6.0, 3.0), (5.3, 3.05), (5.3, 2.3)], ancho / 2 + 0.004, M)
    for s in (1, -1):
        cilindro('chimenea', (5.0, s * 1.05, 3.1), 0.08, 1.6, M['rin'], eje='z', vertices=16)
    caja('remolque', (-1.6, 0, 2.3), (12.0, 2.5, 2.6), M['plastico'], 0.05)
    caja('chasis', (2.0, 0, 0.85), (11.0, 1.0, 0.24), M['metal'], 0.02)
    for y in (1.0, -1.0):
        rueda(M, 6.6, y, 0.52, 0.3)
        for x in (4.4, 3.2, -5.0, -6.2, -7.4):
            rueda(M, x, y, 0.52, 0.28, doble=True)
    punto('carga', 'gps', (6.2, 0, 1.9))
    punto('carga', 'microfono', (5.6, 0, 3.0))
    punto('carga', 'bateria', (5.4, 0.9, 0.9))
    punto('carga', 'sos', (6.0, -0.5, 1.8))
    punto('carga', 'llantas', (-6.2, 1.2, 0.52))
    punto('carga', 'parabrisas', (6.15, 0, 2.95))
    punto('carga', 'cabina', (5.5, 0, 3.0))
    exportar('carga')


def persona():
    """Vendedor en ruta (TAT, mercaderista) con morral: 1,75 m."""
    limpiar()
    M = materiales()
    esfera('cabeza', (0, 0, 1.62), 0.12, M['piel'], (0.9, 0.9, 1.05))
    cilindro('cuello', (0, 0, 1.47), 0.05, 0.1, M['piel'], eje='z', vertices=16)
    esfera('torso', (0, 0, 1.2), 0.22, M['ropa'], (0.85, 1.05, 1.45))
    for s in (1, -1):
        cilindro('brazo', (0, s * 0.27, 1.12), 0.05, 0.6, M['ropa'], eje='z', vertices=16)
        esfera('mano', (0, s * 0.27, 0.8), 0.055, M['piel'])
        cilindro('pierna', (0, s * 0.1, 0.45), 0.075, 0.82, M['jean'], eje='z', vertices=16)
        caja('zapato', (0.05, s * 0.1, 0.04), (0.26, 0.11, 0.08), M['plastico'], 0.03)
    caja('morral', (-0.24, 0, 1.2), (0.18, 0.34, 0.46), M['plastico'], 0.06)
    caja('celular', (0.08, -0.27, 0.86), (0.02, 0.07, 0.14), M['vidrio'], 0.01)
    punto('personas', 'gps', (0.05, -0.2, 0.95))     # bolsillo
    punto('personas', 'bolsillo', (0.05, -0.2, 0.95))
    punto('personas', 'morral', (-0.3, 0, 1.3))
    exportar('personas')


def perro():
    """Perro suelto con collar GPS: 0,6 m de alto."""
    limpiar()
    M = materiales()
    esfera('cuerpo', (0, 0, 0.5), 0.2, M['perro'], (1.9, 1.0, 1.0))
    esfera('cabeza', (0.42, 0, 0.72), 0.13, M['perro'])
    esfera('hocico', (0.55, 0, 0.68), 0.07, M['perro'], (1.3, 0.9, 0.8))
    esfera('nariz', (0.64, 0, 0.7), 0.025, M['plastico'])
    for s in (1, -1):
        esfera('oreja', (0.38, s * 0.09, 0.84), 0.05, M['perro'], (0.6, 0.6, 1.4))
    for x in (0.25, -0.25):
        for y in (0.1, -0.1):
            cilindro('pata', (x, y, 0.2), 0.045, 0.42, M['perro'], eje='z', vertices=12)
    cilindro('cola', (-0.42, 0, 0.62), 0.03, 0.3, M['perro'], eje='x', vertices=12)
    bpy.context.active_object.rotation_euler = (0, -0.8, 0)
    bpy.ops.mesh.primitive_torus_add(location=(0.33, 0, 0.66), major_radius=0.1, minor_radius=0.022, rotation=(0, math.radians(65), 0))
    c = bpy.context.active_object
    c.data.materials.append(M['collar'])
    for p in c.data.polygons:
        p.use_smooth = True
    caja('gps_collar', (0.33, 0, 0.55), (0.06, 0.05, 0.05), M['plastico'], 0.01)
    punto('mascotas', 'gps', (0.33, 0, 0.55))
    punto('mascotas', 'collar', (0.33, 0, 0.55))
    exportar('mascotas')


if __name__ == '__main__':
    carro()
    moto()
    camion('camion')
    camion('flotas')
    carga()
    with open(os.path.join(SALIDA, 'puntos.json'), 'w', encoding='utf-8') as f:
        json.dump(PUNTOS, f, ensure_ascii=False, indent=1)
    print('puntos.json listo')
