# packages/archetypes/src/weapons/AutoMovieArchetypeHolster.ts#AutoMovieArchetypeHolster.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeHolster.ts#AutoMovieArchetypeHolster.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeHolster.ts#AutoMovieArchetypeHolster.create #66afcb3 Opened the function, createHolsterArchetype, the four carrier producers it dispatches to and their declarations, and AutoMovieArchetype.compile. -->

The replay entry for worn carrier props. It reads the saved kind, `holster` when absent, and returns that producer's `AutoMovieArchetype.IConstruction`; it declares nothing and moves nothing.

The method forwards to `packages/archetypes/src/internal/seeded-parameters/createHolsterArchetype.ts#createHolsterArchetype`. Its table holds `create` of `AutoMovieArchetypeStageHolster`, `AutoMovieArchetypeStageBladeCarrier` (for two kinds), `AutoMovieArchetypeStageQuiver` and `AutoMovieArchetypeStagePouch`; another kind is refused by `seeded-parameters/refuseArchetypeVariant.ts#refuseArchetypeVariant` (error data).

Each of those draws with `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler), lists every kind's bands from `internal/wearable-geometry/HOLSTER_OPTIONS.ts` (data) so another kind's size is refused, and ends at `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` and `AutoMovieCoreModelCompiler.compile` (model compiler). The sizes combined with constants go through the model compiler: the blade carrier's body and throat lip through `AutoMovieCoreModelCompiler.derive`, and the quiver's half diameter through `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`, which calls the same operation. The wrapper is Core's pose reader, `readArchetypeOperation` and `createArchetypeBody`.
