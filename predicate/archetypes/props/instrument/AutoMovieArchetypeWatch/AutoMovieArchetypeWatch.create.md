# packages/archetypes/src/props/instrument/AutoMovieArchetypeWatch.ts#AutoMovieArchetypeWatch.create

## @evidence ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeWatch.ts#AutoMovieArchetypeWatch.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/instrument/AutoMovieArchetypeWatch.ts#AutoMovieArchetypeWatch.create #b1d3ba9 Opened create, createWatchArchetype, drawWearable and the archetype compile path. -->

`create` declares a wristwatch lying dial up. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It only calls `packages/archetypes/src/internal/wearable-geometry/createWatchArchetype.ts#createWatchArchetype`. Followed to the end:

- `drawWearable` names the watch bands, and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) picks the values.
- The producer states a strap and a case resting on it, and three contacts, using the drawn figures and constants as they are.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to the model compiler.
