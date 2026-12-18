# packages/archetypes/src/props/instrument/AutoMovieArchetypeCamera.ts#AutoMovieArchetypeCamera.create

## @evidence ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeCamera.ts#AutoMovieArchetypeCamera.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeCamera.ts#AutoMovieArchetypeCamera.create #2fc3c69 Opened create, createCameraArchetype, drawHandheldDevice, declareCamera, the camera model rows and the archetype compile path. -->

`create` declares a compact camera. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It only calls `packages/archetypes/src/internal/handheld-electronics/createCameraArchetype.ts#createCameraArchetype`. Followed to the end:

- `drawHandheldDevice` lists the two read bodies, and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) picks one.
- `declareCamera` states the body, grip bar, lens barrel, shutter button and contacts. The grip bar's radius and offsets, the body's width beside it, the lens radius and the screen's size go through `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`; the barrel's depth is a constant.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to the model compiler.
