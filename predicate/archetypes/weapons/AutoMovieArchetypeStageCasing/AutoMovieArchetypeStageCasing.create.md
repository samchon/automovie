# packages/archetypes/src/weapons/AutoMovieArchetypeStageCasing.ts#AutoMovieArchetypeStageCasing.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageCasing.ts#AutoMovieArchetypeStageCasing.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageCasing.ts#AutoMovieArchetypeStageCasing.create #6e10704 Opened the function, createStageCasingArchetype, declareStageCasing, STAGE_CASING and AutoMovieArchetype.compile. -->

A single fixed-size inert screen token of three stacked cylinders.

The method forwards to `packages/archetypes/src/internal/stage-prop-geometry/createStageCasingArchetype.ts#createStageCasingArchetype`. Its only choice has one entry of figures from `STAGE_CASING` (data), resolved by `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler). `declareStageCasing.ts#declareStageCasing` declares the cylinders and two sites using arithmetic among those stored constants alone; nothing there depends on a scene, a seed or an author value. `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` completes it with `AutoMovieCoreModelCompiler.compile` (model compiler) and returns `AutoMovieArchetype.IConstruction`.
