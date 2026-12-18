# packages/archetypes/src/weapons/AutoMovieArchetypeProjectile.ts#AutoMovieArchetypeProjectile.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeProjectile.ts#AutoMovieArchetypeProjectile.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeProjectile.ts#AutoMovieArchetypeProjectile.create #0abc180 Opened the function, createProjectileArchetype, the three declarations, projectileFlight, the Core draw and derive and AutoMovieArchetype.compile. -->

The virtual prop family of launched, thrown and loaded objects. It chooses a kind, declares a sphere or an upright cylinder with its handles and mass, and returns `AutoMovieArchetype.IConstruction`; no flight is simulated and no motion is stated.

The method forwards to `packages/archetypes/src/internal/projectile-geometry/createProjectileArchetype.ts#createProjectileArchetype`, which draws through `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) and picks one of `declareProjectileCartridge`, `declareProjectileShaft` or `declareProjectileBall` in `projectile-geometry/`. Sizes that follow from drawn ones, namely the stone's diameter from mass and gravity, the grenade's fuze, the bolt's wooden length, the radii that `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` writes and the drag reference area in `internal/stage-prop-geometry/projectileFlight.ts#projectileFlight`, are laws evaluated by `AutoMovieCoreModelCompiler.derive` (model compiler).

The declaration goes to `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` and `AutoMovieCoreModelCompiler.compile` (model compiler). The wrapper adds `AutoMovieCoreCompiledModel.prepare`, `readArchetypeOperation` and `createArchetypeBody`.
