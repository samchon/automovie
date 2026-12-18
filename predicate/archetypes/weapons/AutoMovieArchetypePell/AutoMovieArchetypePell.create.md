# packages/archetypes/src/weapons/AutoMovieArchetypePell.ts#AutoMovieArchetypePell.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypePell.ts#AutoMovieArchetypePell.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypePell.ts#AutoMovieArchetypePell.create #a4514d5 Opened the function, createPellArchetype, declarePell, PELL_BANDS, PELL_UNITS and AutoMovieArchetype.compile. -->

A single upright practice post with a front contact face and a top.

The method forwards to `packages/archetypes/src/internal/stage-prop-geometry/createPellArchetype.ts#createPellArchetype`. Its draw over `PELL_BANDS` and `PELL_UNITS` (data) is `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler). `declarePell.ts#declarePell` states one cylinder with two sites and wood mass, asking `AutoMovieCoreModelCompiler.derive` (model compiler) for the radius. `AutoMovieArchetype.compile` passes the declaration to `AutoMovieCoreModelCompiler.compile` and returns `AutoMovieArchetype.IConstruction`.
