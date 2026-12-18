# packages/archetypes/src/weapons/AutoMovieArchetypeStageMatchlock.ts#AutoMovieArchetypeStageMatchlock.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageMatchlock.ts#AutoMovieArchetypeStageMatchlock.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageMatchlock.ts#AutoMovieArchetypeStageMatchlock.create #9257f2d Opened the function, createStageMatchlockArchetype, declarePeriodGun, declareMatchlock, the profile, requireStockArchetype and AutoMovieArchetype.compile. -->

A non-working long-arm silhouette with an S-arm lock, built entirely from package constants.

The method calls `packages/archetypes/src/internal/stage-prop-geometry/createStageMatchlockArchetype.ts#createStageMatchlockArchetype`, which subtracts two lengths of `STAGE_MATCHLOCK_PROFILE` (data) and passes the result to `packages/archetypes/src/internal/firearm-geometry/declareMatchlock.ts#declareMatchlock` (declaration of the decorative pieces) inside `firearm-geometry/declarePeriodGun.ts#declarePeriodGun` (declaration of body, joint, sites and mass). Every offset in both comes from stored numbers; no caller value enters the arithmetic. `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` uses `@automovie/core#AutoMovieCoreModelCompiler.compile` (model compiler), and `internal/seeded-parameters/requireStockArchetype.ts#requireStockArchetype` unwraps the admission, returning `AutoMovieArchetype`.
