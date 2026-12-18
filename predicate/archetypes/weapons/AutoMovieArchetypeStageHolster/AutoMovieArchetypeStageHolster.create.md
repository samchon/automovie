# packages/archetypes/src/weapons/AutoMovieArchetypeStageHolster.ts#AutoMovieArchetypeStageHolster.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageHolster.ts#AutoMovieArchetypeStageHolster.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageHolster.ts#AutoMovieArchetypeStageHolster.create #53209c8 Opened the function, createStageHolsterArchetype, declareHolster and AutoMovieArchetype.compile. -->

A two-box belt carrier silhouette with a top socket and a belt hook.

The call goes to `packages/archetypes/src/internal/stage-prop-geometry/createStageHolsterArchetype.ts#createStageHolsterArchetype`, where `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) picks one stored ride entry and admits depth and mass. `internal/costume-fittings/declareHolster.ts#declareHolster` places the second box at the drawn ride height with the drawn depth and leaves all else as constants. `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` then calls `AutoMovieCoreModelCompiler.compile` (model compiler) and returns `AutoMovieArchetype.IConstruction`.
