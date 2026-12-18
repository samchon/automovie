# packages/archetypes/src/weapons/AutoMovieArchetypeSiegeEngine.ts#AutoMovieArchetypeSiegeEngine.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeSiegeEngine.ts#AutoMovieArchetypeSiegeEngine.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeSiegeEngine.ts#AutoMovieArchetypeSiegeEngine.create #d0de255 Opened the function, createSiegeEngineArchetype, declareSiegeEngine, its constant modules and AutoMovieArchetype.compile. -->

A jointed timber lever-arm set piece in one of two kinds.

The method calls `packages/archetypes/src/internal/siege-geometry/createSiegeEngineArchetype.ts#createSiegeEngineArchetype`, which draws the kind's sizes with `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) from `SIEGE_BANDS` and `SIEGE_ENGINE_UNITS` (data). `declareSiegeEngine.ts#declareSiegeEngine` declares parts, joints with follower ratios, two line runs and sites from `SIEGE_ARM_ESTIMATES` and `SIEGE_CORD_RADIUS`. Every placement and the joint travel that follow from a drawn size are laws evaluated by `AutoMovieCoreModelCompiler.derive` (model compiler). Poses, lines and mass properties come from `AutoMovieCoreModelCompiler.compile` behind `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, giving `AutoMovieArchetype.IConstruction`.
