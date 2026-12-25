"""Read the imported scene in the authoring reader's background Python interpreter."""

import json
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view


before = set(bpy.data.objects)
scene = bpy.context.scene
scene.render.fps = 24
args = sys.argv[sys.argv.index("--") + 1:]
timeline = len(args) > 1 and args[1] == "timeline"
parts = len(args) > 1 and args[1] == "parts"
rest = len(args) > 1 and args[1] == "rest"
optical = len(args) > 1 and args[1] == "optics"
scene.render.fps_base = float(args[1]) if len(args) == 2 and not (timeline or parts or rest or optical) else 1.0
actions = set(bpy.data.actions)
# The importer otherwise adds a hidden display icosphere for bones. Keep every file mesh in the probe.
bpy.ops.import_scene.gltf(filepath=args[0], disable_bone_shape=True)
objects = [obj for obj in bpy.data.objects if obj not in before and obj.type == "MESH"]
readings = []
optics = []
if optical:
    imported = [item for item in bpy.data.objects if item not in before]
    viewer, = [item for item in imported if item.type == "CAMERA"]
    lamps = {item.data.type: item for item in imported if item.type == "LIGHT"}
    assert sorted(item.data.type for item in imported if item.type == "LIGHT") == ["POINT", "SPOT", "SUN"]
    for seconds in args[2:]:
        instant = float(seconds) * scene.render.fps
        scene.frame_set(int(instant), subframe=instant % 1)
        # Read the animated copies the depsgraph evaluated at this instant.
        graph = bpy.context.evaluated_depsgraph_get()
        lens = viewer.evaluated_get(graph).data
        spot, sun, bulb = (lamps[kind].evaluated_get(graph).data for kind in ("SPOT", "SUN", "POINT"))
        optics.append({
            "fov": lens.angle_y,
            "spot": {
                "energy": spot.energy,
                "color": list(spot.color),
                "angle": spot.spot_size,
                "blend": spot.spot_blend,
                "range": spot.cutoff_distance if spot.use_custom_distance else None,
            },
            "sun": sun.energy,
            "bulb": {"energy": bulb.energy, "range": bulb.cutoff_distance if bulb.use_custom_distance else None},
        })
if parts:
    # The importer turns +Y up into +Z up, so its third axis is the second of the file.
    readings = [{"name": obj.name, "samples": []} for obj in objects]
    for seconds in args[2:]:
        instant = float(seconds) * scene.render.fps
        scene.frame_set(int(instant), subframe=instant % 1)
        graph = bpy.context.evaluated_depsgraph_get()
        for obj, reading in zip(objects, readings):
            world = obj.evaluated_get(graph).matrix_world
            basis = world.to_3x3()
            reading["samples"].append(list(world.translation) + list(basis.col[0]) + list(basis.col[2]))
for obj in objects:
    if parts:
        continue
    if rest:
        posed = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        readings.append({
            "weight": obj.data.shape_keys.key_blocks[1].value,
            "vertices": [list(posed.matrix_world @ vertex.co) for vertex in posed.data.vertices],
        })
        continue
    if timeline:
        camera, = [item for item in bpy.data.objects if item not in before and item.type == "CAMERA"]
        light, = [item for item in bpy.data.objects if item not in before and item.type == "LIGHT" and item.data.type == "POINT"]
        scene.render.resolution_x = 1024
        scene.render.resolution_y = 512
        centers = []
        for seconds in args[2:]:
            instant = float(seconds) * scene.render.fps
            scene.frame_set(int(instant), subframe=instant % 1)
            posed = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
            positions = [(posed.matrix_world @ vertex.co).x for vertex in posed.data.vertices]
            centers.append((min(positions) + max(positions)) / 2)
            projection = world_to_camera_view(scene, camera, posed.matrix_world.translation)
            scene.render.resolution_x, scene.render.resolution_y = 512, 1024
            portrait = world_to_camera_view(scene, camera, posed.matrix_world.translation)
            scene.render.resolution_x, scene.render.resolution_y = 1024, 512
            optics.append({
                "screen": [projection.x, projection.y],
                "portrait": [portrait.x, portrait.y],
                "light": list(light.matrix_world.translation),
                "energy": light.data.energy,
                "color": list(light.data.color),
                "cutoff": light.data.cutoff_distance if light.data.use_custom_distance else None,
                "clip": [camera.data.clip_start, camera.data.clip_end],
            })
        readings.append(centers)
        continue
    if obj.find_armature():
        poses = []
        for frame in (0, 12, 24):
            scene.frame_set(frame)
            posed = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
            poses.append([list(posed.matrix_world @ vertex.co) for vertex in posed.data.vertices])
        if obj.data.shape_keys:
            basis, control = obj.data.shape_keys.key_blocks
            obj.data.shape_keys.animation_data_clear()
            control.value = 0.5
            bpy.context.view_layer.update()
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
    "fps": scene.render.fps,
    "base": scene.render.fps_base,
    "actionRanges": [list(action.frame_range) for action in bpy.data.actions if action not in actions],
    "slots": [slot.target_id_type for action in bpy.data.actions if action not in actions for slot in action.slots],
    "meshes": readings,
    "optics": optics,
}))
