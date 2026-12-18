# packages/archetypes/src/weapons/AutoMovieArchetypeMagazine.ts#AutoMovieArchetypeMagazine.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeMagazine.ts#AutoMovieArchetypeMagazine.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeMagazine.ts#AutoMovieArchetypeMagazine.create #e468115 Opened the function, createMagazineArchetype, declareMagazine, its data tables and AutoMovieArchetype.compile. -->

A plain box screen prop with a top, a hand place and a base, loaded or empty.

It forwards to `packages/archetypes/src/internal/stage-prop-geometry/createMagazineArchetype.ts#createMagazineArchetype`; the band draw by kind over `MAGAZINE_BANDS` and `MAGAZINE_UNITS` (data) is `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler). `declareMagazine.ts#declareMagazine` declares one box and three sites, and the loaded mass, empty mass plus the stored `MAGAZINE_ROUNDS` value, is a law evaluated by `AutoMovieCoreModelCompiler.derive` (model compiler). `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` compiles it with `AutoMovieCoreModelCompiler.compile` into `AutoMovieArchetype.IConstruction`.
