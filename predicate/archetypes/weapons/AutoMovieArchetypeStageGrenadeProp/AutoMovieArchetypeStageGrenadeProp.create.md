# packages/archetypes/src/weapons/AutoMovieArchetypeStageGrenadeProp.ts#AutoMovieArchetypeStageGrenadeProp.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageGrenadeProp.ts#AutoMovieArchetypeStageGrenadeProp.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageGrenadeProp.ts#AutoMovieArchetypeStageGrenadeProp.create #b6474ea Opened the function, createProjectileArchetype, declareProjectileBall and AutoMovieArchetype.compile. -->

A two-part silhouette token: a sphere with a short cylinder on top and one handle on the sphere.

The wrapper fixes the kind to `grenade` and calls `packages/archetypes/src/internal/projectile-geometry/createProjectileArchetype.ts#createProjectileArchetype`. Drawing is `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler). The top cylinder's radius and height follow from the drawn length and diameter, so `declareProjectileBall.ts#declareProjectileBall` gives them as laws to `AutoMovieCoreModelCompiler.derive` (model compiler), as `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` does for the sphere's radius. `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` passes parts and connections to `AutoMovieCoreModelCompiler.compile` (model compiler) and returns the construction without any motion.
