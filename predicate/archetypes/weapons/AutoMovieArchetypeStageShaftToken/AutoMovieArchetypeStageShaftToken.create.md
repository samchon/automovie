# packages/archetypes/src/weapons/AutoMovieArchetypeStageShaftToken.ts#AutoMovieArchetypeStageShaftToken.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageShaftToken.ts#AutoMovieArchetypeStageShaftToken.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageShaftToken.ts#AutoMovieArchetypeStageShaftToken.create #1e368f7 Opened the function, createProjectileArchetype, declareProjectileShaft and AutoMovieArchetype.compile. -->

A slender shaft token in two profiles, with handle, seat and end marks along it.

The method passes its parameters unchanged, under the shared parameter type, to `packages/archetypes/src/internal/projectile-geometry/createProjectileArchetype.ts#createProjectileArchetype`. Catalogue figures and free sizes are resolved by `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler). `declareProjectileShaft.ts#declareProjectileShaft` lists the cylinders and sites; the length left to the shaft beside the head, and the shaft's and head's half widths (through `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`), are laws for `AutoMovieCoreModelCompiler.derive` (model compiler). `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` completes the model through `AutoMovieCoreModelCompiler.compile` (model compiler) and returns `AutoMovieArchetype.IConstruction`.
