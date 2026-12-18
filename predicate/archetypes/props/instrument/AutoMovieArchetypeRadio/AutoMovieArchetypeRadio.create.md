# packages/archetypes/src/props/instrument/AutoMovieArchetypeRadio.ts#AutoMovieArchetypeRadio.create

## @evidence ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeRadio.ts#AutoMovieArchetypeRadio.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeRadio.ts#AutoMovieArchetypeRadio.create #1de5272 Opened create, createRadioArchetype, drawHandheldDevice, declareFacedDevice, declareDeviceSlab, the radio rows and the archetype compile path. -->

`create` declares an upright two-way radio. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It only calls `packages/archetypes/src/internal/handheld-electronics/createRadioArchetype.ts#createRadioArchetype`. Followed to the end:

- `drawHandheldDevice` lists the battery configurations, and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) picks one whole.
- `declareFacedDevice` states one slab through `declareDeviceSlab`, a grip over its back and the speaker face, using the drawn figures as they are.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to the model compiler.
