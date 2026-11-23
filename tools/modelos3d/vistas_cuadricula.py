"""Vistas ortográficas (frente y lado) de cada .glb para ubicar los puntos de instalación en modelos.json.
Uso: blender --background --python tools/modelos3d/vistas_cuadricula.py -- <carpeta_salida> modelo1 modelo2…
Frente = mirando desde +X (el frente del modelo); lado = mirando desde −Y (lado derecho, conductor a la izquierda).
La imagen cubre exactamente la caja del modelo: el 0–100 % de la imagen es el 0–1 de modelos.json."""
import math
import os
import sys

import bpy
from mathutils import Vector

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
args = sys.argv[sys.argv.index('--') + 1:]
SALIDA, MODELOS = args[0], args[1:]

for nombre in MODELOS:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(RAIZ, 'frontend', 'public', '3d', nombre + '.glb'))
    objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    mn = Vector([min(p[i] for p in pts) for i in range(3)])
    mx = Vector([max(p[i] for p in pts) for i in range(3)])
    c = (mn + mx) / 2
    d = mx - mn
    w = bpy.data.worlds.new('w')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[1].default_value = 1.5
    bpy.context.scene.world = w
    sol = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN'))
    sol.data.energy = 3
    sol.rotation_euler = (math.radians(40), math.radians(20), math.radians(30))
    bpy.context.collection.objects.link(sol)
    r = bpy.context.scene.render
    r.engine = 'BLENDER_EEVEE_NEXT'
    for vista, pos, rot, ancho, alto in (
        ('frente', (mx.x + 50, c.y, c.z), (math.pi / 2, 0, math.pi / 2), d.y, d.z),
        ('lado', (c.x, mn.y - 50, c.z), (math.pi / 2, 0, 0), d.x, d.z),
    ):
        cam = bpy.data.objects.new('cam_' + vista, bpy.data.cameras.new('cam'))
        cam.data.type = 'ORTHO'
        cam.data.ortho_scale = max(ancho, alto)
        cam.data.clip_end = 1000
        cam.location = pos
        cam.rotation_euler = rot
        bpy.context.collection.objects.link(cam)
        bpy.context.scene.camera = cam
        escala = 900 / max(ancho, alto)
        r.resolution_x, r.resolution_y = max(16, int(ancho * escala)), max(16, int(alto * escala))
        r.filepath = os.path.join(SALIDA, f'cuad_{nombre}_{vista}.png')
        bpy.ops.render.render(write_still=True)
