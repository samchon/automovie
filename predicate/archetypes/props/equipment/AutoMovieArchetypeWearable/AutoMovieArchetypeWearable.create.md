# packages/archetypes/src/props/equipment/AutoMovieArchetypeWearable.ts#AutoMovieArchetypeWearable.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeWearable.ts#AutoMovieArchetypeWearable.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeWearable.ts#AutoMovieArchetypeWearable.create #7b371d7 Opened the function, createWearableArchetype, WEARABLE_PRODUCERS, the four producers, refuseArchetypeVariant and AutoMovieArchetype.compile. -->

A replay entry for saved wearables. It only reads the saved `kind` and hands the recipe to that kind's producer, returning `AutoMovieArchetype.IConstruction`; it declares no part and no motion of its own.

The method forwards to `packages/archetypes/src/internal/wearable-geometry/createWearableArchetype.ts#createWearableArchetype`. A kind outside the table is answered by `internal/seeded-parameters/refuseArchetypeVariant.ts#refuseArchetypeVariant`, which builds an error record and nothing else. Otherwise the producer is read from `wearable-geometry/WEARABLE_PRODUCERS.ts` (data) and is one of `createWatchArchetype`, `createHatArchetype`, `createSpectaclesArchetype` or `createCyclingHelmetArchetype`, each in `wearable-geometry/`.

Each producer calls `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) on `wearable-geometry/drawWearable.ts#drawWearable`, takes any size that follows from a drawn one through `AutoMovieCoreModelCompiler.derive` (model compiler), and ends at `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which calls `AutoMovieCoreModelCompiler.compile` (model compiler). The watch states its drawn sizes and two strap constants as they are.

`compile` adds only what Core returns: the pose reader of `AutoMovieCoreCompiledModel.prepare`, the rest pose read by `readArchetypeOperation` and the body copied by `createArchetypeBody`.
