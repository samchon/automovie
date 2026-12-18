# packages/archetypes/src/weapons/AutoMovieArchetypeLongGun.ts#AutoMovieArchetypeLongGun.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeLongGun.ts#AutoMovieArchetypeLongGun.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeLongGun.ts#AutoMovieArchetypeLongGun.create #0b3b3f1 Opened the function, createLongGunArchetype, declareLongGun, its four action mechanisms with declareFlintlock, sumDrawnSizes and AutoMovieArchetype.compile. -->

A shouldered screen prop in five kinds, declared as jointed scenery for virtual use.

The method calls `packages/archetypes/src/internal/stage-mechanisms/createLongGunArchetype.ts#createLongGunArchetype`. Kind, record and free sizes come from `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) over `LONG_GUN_BANDS`, `LONG_GUN_MODELS` and `LONG_GUN_UNITS` (data). `internal/firearm-geometry/declareLongGun.ts#declareLongGun` declares the shared body and sites, and one of `declareMusketAction`, `declareBoltAction`, `declareLeverAction` or `declareSlidingAction` adds the kind's moving pieces. Every station along the model that follows from a drawn size, in the factory and in those declarations, is evaluated by `firearm-geometry/sumDrawnSizes.ts#sumDrawnSizes`, which calls `AutoMovieCoreModelCompiler.derive` (model compiler). `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` ends in `AutoMovieCoreModelCompiler.compile` and returns `AutoMovieArchetype.IConstruction`.
