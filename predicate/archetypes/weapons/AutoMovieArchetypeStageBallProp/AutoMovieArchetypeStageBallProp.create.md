# packages/archetypes/src/weapons/AutoMovieArchetypeStageBallProp.ts#AutoMovieArchetypeStageBallProp.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageBallProp.ts#AutoMovieArchetypeStageBallProp.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageBallProp.ts#AutoMovieArchetypeStageBallProp.create #797de61 Opened the function, createProjectileArchetype, declareProjectileBall and AutoMovieArchetype.compile. -->

A small round display token with one handle, returned as `AutoMovieArchetype.IConstruction`.

The method adds the fixed kind `ball` to the caller's parameters and forwards them to `packages/archetypes/src/internal/projectile-geometry/createProjectileArchetype.ts#createProjectileArchetype`. That helper has `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) admit diameter and mass, then `declareProjectileBall.ts#declareProjectileBall` states one sphere on the floor, its radius a half-diameter law written by `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` for `derive`, with flight data read through `AutoMovieCoreModelCompiler.derive` (model compiler). `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the statement to `AutoMovieCoreModelCompiler.compile` (model compiler) and wraps the result with Core's pose reader and a copied body.
