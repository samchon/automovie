# packages/archetypes/src/weapons/AutoMovieArchetypeStageCartridgeProp.ts#AutoMovieArchetypeStageCartridgeProp.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageCartridgeProp.ts#AutoMovieArchetypeStageCartridgeProp.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageCartridgeProp.ts#AutoMovieArchetypeStageCartridgeProp.create #67950b0 Opened the function, createProjectileArchetype, declareProjectileCartridge and AutoMovieArchetype.compile. -->

An inert paper-cylinder token standing on one end, with a pinch site and an end surface.

Its only step is `packages/archetypes/src/internal/projectile-geometry/createProjectileArchetype.ts#createProjectileArchetype` with kind `cartridge`. The sizes and mass come from `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler). `declareProjectileCartridge.ts#declareProjectileCartridge` then lists a single cylinder whose radius `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` states as a half-diameter law for `AutoMovieCoreModelCompiler.derive` (model compiler) and whose height is the drawn length. `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` calls `AutoMovieCoreModelCompiler.compile` (model compiler), which seats the cylinder and resolves both sites, and returns `AutoMovieArchetype.IConstruction`.
