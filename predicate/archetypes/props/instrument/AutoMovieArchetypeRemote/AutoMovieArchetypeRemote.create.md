# packages/archetypes/src/props/instrument/AutoMovieArchetypeRemote.ts#AutoMovieArchetypeRemote.create

## @evidence ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeRemote.ts#AutoMovieArchetypeRemote.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeRemote.ts#AutoMovieArchetypeRemote.create #a8693d1 Opened create, createRemoteArchetype, drawHandheldDevice, declareRemote, declareDeviceSlab, declareDeviceGrips and the archetype compile path. -->

`create` declares an upright remote control. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It only calls `packages/archetypes/src/internal/handheld-electronics/createRemoteArchetype.ts#createRemoteArchetype`. Followed to the end:

- `drawHandheldDevice` lists the remote bands, and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) picks the size and mass.
- `declareRemote` states one slab, the grasps of `declareDeviceGrips` and a button. The button's height and the grasp's place and length go through `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to the model compiler.
