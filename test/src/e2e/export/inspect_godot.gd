extends SceneTree


func _initialize() -> void:
	call_deferred("_observe")


func _observe() -> void:
	var document := GLTFDocument.new()
	var state := GLTFState.new()
	state.handle_binary_image_mode = GLTFState.HANDLE_BINARY_IMAGE_MODE_EMBED_AS_UNCOMPRESSED
	var result := document.append_from_file(OS.get_cmdline_user_args()[0], state)
	if result != OK:
		quit(result)
		return
	var arguments := OS.get_cmdline_user_args()
	var timeline := arguments.size() > 1 and arguments[1] == "timeline"
	var articulated := arguments.size() > 1 and arguments[1] == "parts"
	var rest := arguments.size() > 1 and arguments[1] == "rest"
	var scene := document.generate_scene(state, 30.0, false, false) if timeline else document.generate_scene(state)
	var optics := []
	var view: SubViewport
	if timeline:
		view = SubViewport.new()
		view.size = Vector2i(1024, 512)
		root.add_child(view)
		view.add_child(scene)
	else:
		root.add_child(scene)
	var player: AnimationPlayer
	for child in scene.find_children("*", "AnimationPlayer", true, false):
		player = child
		break
	var readings := []
	var parts: Array[MeshInstance3D] = []
	var classes := []
	var pending := [scene]
	while not pending.is_empty():
		var node: Node = pending.pop_back()
		classes.append(node.get_class())
		pending.append_array(node.get_children())
		if node is MeshInstance3D:
			if rest:
				var imported := _bake_positions(node)
				var initial: float = node.get_blend_shape_value(0)
				node.set_blend_shape_value(0, arguments[2].to_float())
				readings.append({"weight": initial, "vertices": imported, "restored": _bake_positions(node)})
				continue
			if articulated:
				parts.append(node)
				readings.append({"name": str(node.name), "samples": []})
				continue
			var mesh: Mesh = node.mesh
			var arrays := mesh.surface_get_arrays(0)
			var vertices := []
			for point in arrays[Mesh.ARRAY_VERTEX]:
				vertices.append([point.x, point.y, point.z])
			if timeline:
				var cameras := scene.find_children("*", "Camera3D", true, false)
				var lights := scene.find_children("*", "OmniLight3D", true, false)
				if cameras.size() != 1 or lights.size() != 1:
					quit(1)
					return
				var camera := cameras[0] as Camera3D
				var light := lights[0] as OmniLight3D
				var centers := []
				player.play(player.get_animation_list()[0])
				for index in range(2, arguments.size()):
					player.seek(arguments[index].to_float(), true)
					var low := INF
					var high := -INF
					for vertex in arrays[Mesh.ARRAY_VERTEX]:
						var x: float = (node.global_transform * vertex).x
						low = minf(low, x)
						high = maxf(high, x)
					centers.append((low + high) / 2.0)
					var point := camera.unproject_position(node.global_position)
					view.size = Vector2i(512, 1024)
					var portrait := camera.unproject_position(node.global_position)
					view.size = Vector2i(1024, 512)
					var location := light.global_position
					var color := light.light_color.srgb_to_linear()
					optics.append({
						"screen": [point.x, point.y],
						"portrait": [portrait.x, portrait.y],
						"light": [location.x, location.y, location.z],
						"energy": light.light_energy,
						"color": [color.r, color.g, color.b],
						"cutoff": light.omni_range,
						"clip": [camera.near, camera.far],
					})
				readings.append(centers)
				continue
			if node.skin != null:
				var skeleton := node.get_node(node.skeleton) as Skeleton3D
				var skin: Skin = node.skin
				var palettes := []
				var mixes := []
				player.play(player.get_animation_list()[0])
				for seconds in [0.0, 0.5, 1.0]:
					player.seek(seconds, true)
					if node.get_blend_shape_count():
						mixes.append(_bake_positions(node))
					var palette := []
					for slot in range(skin.get_bind_count()):
						var joint := skin.get_bind_bone(slot)
						if joint == -1:
							joint = skeleton.find_bone(skin.get_bind_name(slot))
						var pose := skeleton.global_transform * skeleton.get_bone_global_pose(joint) * skin.get_bind_pose(slot)
						var columns := []
						for column in [pose.basis.x, pose.basis.y, pose.basis.z, pose.origin]:
							columns.append([column.x, column.y, column.z])
						palette.append(columns)
					palettes.append(palette)
				var shapes := []
				for index in range(node.get_blend_shape_count()):
					node.set_blend_shape_value(index, 0.5)
					mixes.append(_bake_positions(node))
					shapes.append({
						"mixes": mixes,
						"normalized": (mesh as ArrayMesh).blend_shape_mode == Mesh.BLEND_SHAPE_MODE_NORMALIZED,
					})
				# Recover the stored UNORM16 values before JSON decimal formatting.
				var packed_weights := []
				for weight in arrays[Mesh.ARRAY_WEIGHTS]:
					packed_weights.append(roundi(weight * 65535.0))
				readings.append({
					"vertices": vertices,
					"palettes": palettes,
					"shapes": shapes,
					"groups": skin.get_bind_count(),
					"faces": arrays[Mesh.ARRAY_INDEX].size() / 3,
					"packedWeights": packed_weights,
					"bones": Array(arrays[Mesh.ARRAY_BONES]),
				})
				continue
			var material: StandardMaterial3D = mesh.surface_get_material(0)
			readings.append({
				"vertices": vertices,
				"faces": arrays[Mesh.ARRAY_INDEX].size() / 3,
				"cutoff": material.alpha_scissor_threshold,
				"transparency": material.transparency,
				"cull": material.cull_mode,
				"metallic": material.metallic,
				"roughness": material.roughness,
				"metallicChannel": material.metallic_texture_channel,
				"roughnessChannel": material.roughness_texture_channel,
			})
	if arguments.size() > 1 and arguments[1] == "optics":
		var cameras := scene.find_children("*", "Camera3D", true, false)
		var spots := scene.find_children("*", "SpotLight3D", true, false)
		var suns := scene.find_children("*", "DirectionalLight3D", true, false)
		var bulbs := scene.find_children("*", "OmniLight3D", true, false)
		if cameras.size() != 1 or spots.size() != 1 or suns.size() != 1 or bulbs.size() != 1:
			quit(1)
			return
		# The first reading is the static import before playback starts.
		optics.append(_read_optics(cameras[0], spots[0], suns[0], bulbs[0]))
		player.play(player.get_animation_list()[0])
		for index in range(2, arguments.size()):
			player.seek(arguments[index].to_float(), true)
			optics.append(_read_optics(cameras[0], spots[0], suns[0], bulbs[0]))
	if articulated:
		player.play(player.get_animation_list()[0])
		for index in range(2, arguments.size()):
			player.seek(arguments[index].to_float(), true)
			for i in range(parts.size()):
				var world := parts[i].global_transform
				var sample := []
				for axis in [world.origin, world.basis.x, world.basis.y]:
					sample.append_array([axis.x, axis.y, axis.z])
				readings[i].samples.append(sample)
	print("AUTOMOVIE_OBSERVATION " + JSON.stringify({
		"editor": Engine.is_editor_hint(),
		"parsedMeshes": state.get_meshes().size(),
		"classes": classes,
		"animations": Array(player.get_animation_list()) if player != null else [],
		"images": state.get_images().size(),
		"meshes": readings,
		"optics": optics,
	}))
	if timeline:
		view.free()
	else:
		scene.free()
	quit()


## Report the stored properties without colour or unit conversion.
func _read_optics(camera: Camera3D, spot: SpotLight3D, sun: DirectionalLight3D, bulb: OmniLight3D) -> Dictionary:
	var color := spot.light_color
	return {
		"fov": camera.fov,
		"spot": {
			"energy": spot.light_energy,
			"color": [color.r, color.g, color.b],
			"angle": spot.spot_angle,
			"blend": spot.spot_angle_attenuation,
			"range": spot.spot_range,
		},
		"sun": sun.light_energy,
		"bulb": {"energy": bulb.light_energy, "range": bulb.omni_range},
	}


func _bake_positions(instance: MeshInstance3D) -> Array:
	var baked := instance.bake_mesh_from_current_blend_shape_mix()
	var positions := []
	for position in baked.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]:
		positions.append([position.x, position.y, position.z])
	return positions
