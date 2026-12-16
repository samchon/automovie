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
	var scene := document.generate_scene(state, 30.0, false, false) if timeline else document.generate_scene(state)
	root.add_child(scene)
	var player: AnimationPlayer
	for child in scene.find_children("*", "AnimationPlayer", true, false):
		player = child
		break
	var readings := []
	var classes := []
	var pending := [scene]
	while not pending.is_empty():
		var node: Node = pending.pop_back()
		classes.append(node.get_class())
		pending.append_array(node.get_children())
		if node is MeshInstance3D:
			var mesh: Mesh = node.mesh
			var arrays := mesh.surface_get_arrays(0)
			var vertices := []
			for point in arrays[Mesh.ARRAY_VERTEX]:
				vertices.append([point.x, point.y, point.z])
			if timeline:
				var centers := []
				player.play("take")
				for index in range(2, arguments.size()):
					player.seek(arguments[index].to_float(), true)
					var low := INF
					var high := -INF
					for vertex in arrays[Mesh.ARRAY_VERTEX]:
						var x: float = (node.global_transform * vertex).x
						low = minf(low, x)
						high = maxf(high, x)
					centers.append((low + high) / 2.0)
				readings.append(centers)
				continue
			if node.skin != null:
				var skeleton := node.get_node(node.skeleton) as Skeleton3D
				var skin: Skin = node.skin
				var palettes := []
				player.play("slide")
				for seconds in [0.0, 0.5, 1.0]:
					player.seek(seconds, true)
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
				# Recover the stored UNORM16 values before JSON decimal formatting.
				var packed_weights := []
				for weight in arrays[Mesh.ARRAY_WEIGHTS]:
					packed_weights.append(roundi(weight * 65535.0))
				readings.append({
					"vertices": vertices,
					"palettes": palettes,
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
	print("AUTOMOVIE_OBSERVATION " + JSON.stringify({
		"version": Engine.get_version_info().string,
		"editor": Engine.is_editor_hint(),
		"parsedMeshes": state.get_meshes().size(),
		"classes": classes,
		"animations": Array(player.get_animation_list()) if player != null else [],
		"images": state.get_images().size(),
		"meshes": readings,
	}))
	scene.free()
	quit()
