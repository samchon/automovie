# packages/archetypes/src/siege/AutoMovieArchetypeTrebuchet.ts#AutoMovieArchetypeTrebuchet.create

## @evidence ../../../../packages/archetypes/src/siege/AutoMovieArchetypeTrebuchet.ts#AutoMovieArchetypeTrebuchet.create

<!-- @evidenceReview ../../../../packages/archetypes/src/siege/AutoMovieArchetypeTrebuchet.ts#AutoMovieArchetypeTrebuchet.create #aef27fa Opened the function, createSiegeEngineArchetype and declareSiegeEngine. -->

The counterweight variant of the lever-arm set piece, offered under its own name.

The function only fills in the fixed `kind` and a default id and calls `packages/archetypes/src/internal/siege-geometry/createSiegeEngineArchetype.ts#createSiegeEngineArchetype`. From there `@automovie/core#AutoMovieCoreModelCompiler.draw` draws the sizes, `declareSiegeEngine.ts#declareSiegeEngine` states the structure with its derived placements through `AutoMovieCoreModelCompiler.derive`, and `AutoMovieCoreModelCompiler.compile` builds it (all model compiler). The return type is `AutoMovieArchetype.IConstruction`.
