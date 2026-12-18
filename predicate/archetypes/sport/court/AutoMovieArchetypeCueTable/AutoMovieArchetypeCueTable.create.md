# packages/archetypes/src/sport/court/AutoMovieArchetypeCueTable.ts#AutoMovieArchetypeCueTable.create

## @evidence ../../../../../packages/archetypes/src/sport/court/AutoMovieArchetypeCueTable.ts#AutoMovieArchetypeCueTable.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/court/AutoMovieArchetypeCueTable.ts#AutoMovieArchetypeCueTable.create #d1e1229 Opened the function, createCueTableArchetype, declareCueTable, CUE_TABLE_BANDS, CUE_TABLE_UNITS, CUE_TABLE_MOUTH, CUE_TABLE_BALL, AutoMovieArchetypeBand, AutoMovieArchetypeUnits, createArchetypeBand and the archetype compile path. -->

A pool table is declared as a cabinet, a centre bed and four pocket-cut side beds, the cushion rails between the six pockets, a site at each pocket mouth, the bed and rail ledges and the mass. It states no motion; the return is `AutoMovieArchetype.IConstruction`.

`create` only calls `packages/archetypes/src/internal/sport-implements/createCueTableArchetype.ts#createCueTableArchetype`. Followed to the end:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) draws the playing surface, height, nose ratio, rail width and mass from `CUE_TABLE_BANDS` in `CUE_TABLE_UNITS`, data of the family recorded through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`.
- `packages/archetypes/src/internal/sport-implements/declareCueTable.ts#declareCueTable` builds the declaration. Every size or offset that follows a drawn value (the cabinet's top under the bed, the cushion's height from the nose ratio and the ball, the stretch of side cushion, the end cushion, the cabinet's outer width and length and the pocket centres) is a law read by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The pocket mouths and the bed's depth are constants.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` passes the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler), after which `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody` form the instance.

Setting the rails on the cabinet's edge, fitting the beds against them and the inertia are the model compiler's.
