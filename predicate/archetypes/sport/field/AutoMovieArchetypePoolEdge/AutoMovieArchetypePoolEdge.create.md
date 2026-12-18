# packages/archetypes/src/sport/field/AutoMovieArchetypePoolEdge.ts#AutoMovieArchetypePoolEdge.create

## @evidence ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypePoolEdge.ts#AutoMovieArchetypePoolEdge.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypePoolEdge.ts#AutoMovieArchetypePoolEdge.create #9f56181 Opened the function, createPoolEdgeArchetype, declarePoolEdge, POOL_EDGE_BANDS, POOL_EDGE_WALL, POOL_EDGE_UNITS, POOL_EDGE_ESTIMATES, AutoMovieArchetypeBand, createArchetypeBand and the archetype compile path. -->

The pool edge family declares a length of end wall with its deck lip and rest ledge, and for a starting platform also a pedestal, a sloped top and a backstroke grip, with the surfaces, ledges, bar and mass a swimmer contacts. It states no motion; the return is `AutoMovieArchetype.IConstruction`.

`create` only calls `packages/archetypes/src/internal/field-and-court/createPoolEdgeArchetype.ts#createPoolEdgeArchetype`. Followed to the end:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) resolves the kind and draws its dimensions from `POOL_EDGE_BANDS`, whose shared rows are `POOL_EDGE_WALL`, in `POOL_EDGE_UNITS`. These are the federation's figures recorded through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`.
- `packages/archetypes/src/internal/field-and-court/declarePoolEdge.ts#declarePoolEdge` builds the declaration. The wall's height, the water's surface below the deck, the ledge's depth below the water, the pedestal's section and setback, the platform's place and the grip's ends and height are each laws read by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The pedestal's height is left to a `cast` from the floor to the top, which the compiler resolves.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler); `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody` build the returned instance.

The sloped top's turn, the cast, the sites' frames and the inertia are model compiler results.
