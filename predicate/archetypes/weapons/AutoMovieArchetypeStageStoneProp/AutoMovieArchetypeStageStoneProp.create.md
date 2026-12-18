# packages/archetypes/src/weapons/AutoMovieArchetypeStageStoneProp.ts#AutoMovieArchetypeStageStoneProp.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageStoneProp.ts#AutoMovieArchetypeStageStoneProp.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageStoneProp.ts#AutoMovieArchetypeStageStoneProp.create #7b66b28 Opened the function, createProjectileArchetype, declareProjectileBall and the Core law evaluator. -->

A hand stone token: one stone sphere and one handle.

The function only passes the parameters with kind `stone` to `packages/archetypes/src/internal/projectile-geometry/createProjectileArchetype.ts#createProjectileArchetype`. Mass and specific gravity are admitted by `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler). The diameter is not drawn: it follows from those two, so `declareProjectileBall.ts#declareProjectileBall` states the cube-root relation as a law and `AutoMovieCoreModelCompiler.derive` (model compiler) evaluates it, and the result is recorded as a derived dimension. Its half, the sphere's radius, is a second law from `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` evaluated the same way. `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` and `AutoMovieCoreModelCompiler.compile` (model compiler) then build the sphere and return the construction.
