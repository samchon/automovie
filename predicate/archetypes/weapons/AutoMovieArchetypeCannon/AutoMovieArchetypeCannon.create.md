# packages/archetypes/src/weapons/AutoMovieArchetypeCannon.ts#AutoMovieArchetypeCannon.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeCannon.ts#AutoMovieArchetypeCannon.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeCannon.ts#AutoMovieArchetypeCannon.create #612d129 Opened the function, createCannonArchetype, the six cannon declarations, scaleDrawnSize and AutoMovieArchetype.compile. -->

Virtual artillery set dressing in four kinds, kept as a model declaration for scenes.

The method calls `packages/archetypes/src/internal/stage-mechanisms/createCannonArchetype.ts#createCannonArchetype`; `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) settles the kind's sizes and records from `CANNON_BANDS`, `CANNON_MODELS` and `CANNON_UNITS` (data), and a table picks `declareFieldGun`, `declareNavalGun`, `declareMortar` or `declareSwivelGun` in `internal/firearm-geometry`. The field gun, with its tube and wheel sub-declarations, places parts from stored constants alone and only passes its drawn travel through. The other three take each size that depends on a drawn value from `firearm-geometry/scaleDrawnSize.ts#scaleDrawnSize` or directly from `AutoMovieCoreModelCompiler.derive` (model compiler); the naval carriage rests at the larger of the two derived truck radii. `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` ends in `AutoMovieCoreModelCompiler.compile` and returns `AutoMovieArchetype.IConstruction`.
