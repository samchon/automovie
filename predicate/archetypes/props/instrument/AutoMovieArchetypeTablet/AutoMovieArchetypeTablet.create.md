# packages/archetypes/src/props/instrument/AutoMovieArchetypeTablet.ts#AutoMovieArchetypeTablet.create

## @evidence ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeTablet.ts#AutoMovieArchetypeTablet.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeTablet.ts#AutoMovieArchetypeTablet.create #918d5a1 Opened create, createTabletArchetype, drawHandheldDevice, declareFacedDevice, declareDeviceSlab, the tablet rows and the archetype compile path. -->

`create` declares an upright tablet. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It only calls `packages/archetypes/src/internal/handheld-electronics/createTabletArchetype.ts#createTabletArchetype`. Followed to the end:

- `drawHandheldDevice` lists the two configurations, and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) picks one.
- `declareFacedDevice` states one slab through `declareDeviceSlab`, a grip over its back and the screen face, using the drawn figures as they are.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to the model compiler.
