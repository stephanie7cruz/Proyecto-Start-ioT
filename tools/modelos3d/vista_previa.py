"""Render de revisión de cada .glb (3/4 frontal). Uso: blender --background --python tools/modelos3d/vista_previa.py -- <carpeta_salida>"""
import math
import os
import sys

import bpy
from mathutils import Vector

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ENTRADA = os.path.join(RAIZ, 'frontend', 'public', '3d')
SALIDA = sys.argv[sys.argv.index('--') + 1]

for nombre in (sys.argv[sys.argv.index('--') + 2:] or ['carro', 'moto', 'camion', 'carga', 'casa', 'finca', 'edificio', 'apartamento', 'persona']):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ENTRADA, nombre + '.glb'))
    objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    centro = (mn + mx) / 2
    radio = (mx - mn).length / 2
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    bpy.context.collection.objects.link(cam)
    d = radio * 2.4
    cam.location = centro + Vector((d * math.cos(math.radians(35)), -d * math.sin(math.radians(35)), d * 0.45))
    cam.rotation_euler = (centro - cam.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = cam
    sol = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN'))
    sol.data.energy = 4
    sol.rotation_euler = (math.radians(50), 0, math.radians(30))
    bpy.context.collection.objects.link(sol)
    w = bpy.data.worlds.new('w')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.85, 0.88, 0.92, 1)
    bpy.context.scene.world = w
    r = bpy.context.scene.render
    r.engine = 'BLENDER_EEVEE_NEXT'
    r.resolution_x, r.resolution_y = 800, 500
    r.filepath = os.path.join(SALIDA, 'prev_' + nombre + '.png')
    bpy.ops.render.render(write_still=True)
