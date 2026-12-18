# packages/archetypes/src/weapons/AutoMovieArchetypeStageRoundProp.ts#AutoMovieArchetypeStageRoundProp.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageRoundProp.ts#AutoMovieArchetypeStageRoundProp.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageRoundProp.ts#AutoMovieArchetypeStageRoundProp.create #281690a Opened the function, createProjectileArchetype, declareProjectileBall, PROJECTILE_MODELS and AutoMovieArchetype.compile. -->

A catalogued heavy sphere token held with two hands, returned as `AutoMovieArchetype.IConstruction`.

The call sets kind `roundShot` and enters `packages/archetypes/src/internal/projectile-geometry/createProjectileArchetype.ts#createProjectileArchetype`. The catalogue entry's figures from `PROJECTILE_MODELS` (data) are selected by `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler). `declareProjectileBall.ts#declareProjectileBall` then declares one sphere whose radius, half that diameter, comes from `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` and the same `derive`, its surface and its handle, taking the flight record through `AutoMovieCoreModelCompiler.derive` (model compiler). Placement and mass properties are Core's work when `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` calls `AutoMovieCoreModelCompiler.compile` (model compiler).
