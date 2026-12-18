# packages/archetypes/src/props/instrument/AutoMovieArchetypePhone.ts#AutoMovieArchetypePhone.create

## @evidence ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypePhone.ts#AutoMovieArchetypePhone.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypePhone.ts#AutoMovieArchetypePhone.create #db763d2 Opened create, createPhoneArchetype, drawHandheldDevice, declarePhone, declareDeviceSlab, declareDeviceGrips and the archetype compile path. -->

`create` declares an upright smartphone. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It only calls `packages/archetypes/src/internal/handheld-electronics/createPhoneArchetype.ts#createPhoneArchetype`. Followed to the end:

- `drawHandheldDevice` lists the phone bands, and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) picks the size and mass.
- `declarePhone` states one slab through `declareDeviceSlab`, the grasps through `declareDeviceGrips`, and the screen and lens. Every share of the drawn width or height goes through `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to the model compiler.
