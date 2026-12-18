# packages/archetypes/src/props/instrument/AutoMovieArchetypeDevice.ts#AutoMovieArchetypeDevice.create

## @evidence ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeDevice.ts#AutoMovieArchetypeDevice.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeDevice.ts#AutoMovieArchetypeDevice.create #0204cfd Opened create, createDeviceArchetype, drawHandheldDevice, the five device declarations they reach, the model rows and the archetype compile path. -->

`create` declares a saved phone, camera, remote, tablet or two-way radio. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It only calls `packages/archetypes/src/internal/handheld-electronics/createDeviceArchetype.ts#createDeviceArchetype`. Followed to the end:

- `drawHandheldDevice` lists each kind's bands or read models, and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) picks the values.
- `declarePhone`, `declareCamera`, `declareRemote` and `declareFacedDevice` state the case, its grip bar, lens, button and contacts. Every place and size taken from a drawn figure goes through `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to the model compiler.

Meshes, mass properties and site frames are the model compiler's.
