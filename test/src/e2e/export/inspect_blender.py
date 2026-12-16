"""Read the imported scene in Blender's background Python interpreter."""

import json
import sys

import bpy


before = set(bpy.data.objects)
scene = bpy.context.scene
scene.render.fps = 24
args = sys.argv[sys.argv.index("--") + 1:]
timeline = len(args) > 1 and args[1] == "timeline"
scene.render.fps_base = float(args[1]) if len(args) == 2 and not timeline else 1.0
actions = set(bpy.data.actions)
# Blender otherwise adds a hidden display icosphere for bones. Keep every file mesh in the probe.
bpy.ops.import_scene.gltf(filepath=args[0], disable_bone_shape=True)
objects = [obj for obj in bpy.data.objects if obj not in before and obj.type == "MESH"]
readings = []
for obj in objects:
    if timeline:
        centers = []
        for seconds in args[2:]:
            instant = float(seconds) * scene.render.fps
            scene.frame_set(int(instant), subframe=instant % 1)
            posed = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
            positions = [(posed.matrix_world @ vertex.co).x for vertex in posed.data.vertices]
            centers.append((min(positions) + max(positions)) / 2)
        readings.append(centers)
        continue
    if obj.find_armature():
        poses = []
        for frame in (0, 12, 24):
            scene.frame_set(frame)
            posed = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
            poses.append([list(posed.matrix_world @ vertex.co) for vertex in posed.data.vertices])
        readings.append({
            "poses": poses,
            "groups": len(obj.vertex_groups),
            "weights": [sorted(link.weight for link in vertex.groups) for vertex in obj.data.vertices],
            "faces": len(obj.data.polygons),
        })
        continue
    material = obj.active_material
    nodes = material.node_tree.nodes
    images = [node.image for node in nodes if node.type == "TEX_IMAGE"]
    readings.append({
        "vertices": [list(obj.matrix_world @ vertex.co) for vertex in obj.data.vertices],
        "faces": len(obj.data.polygons),
        "backfaceCulling": material.use_backface_culling,
        "thresholds": [
            node.inputs[1].default_value
            for node in nodes
            if node.type == "MATH" and node.operation == "LESS_THAN"
        ],
        "images": [
            {"size": list(image.size), "alpha": list(image.pixels)[3::4]}
            for image in images
        ],
    })
print("AUTOMOVIE_OBSERVATION " + json.dumps({
    "version": list(bpy.app.version),
    "fps": scene.render.fps,
    "base": scene.render.fps_base,
    "actionRanges": [list(action.frame_range) for action in bpy.data.actions if action not in actions],
    "meshes": readings,
}))
