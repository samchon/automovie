# packages/archetypes/src/weapons/AutoMovieArchetypeHandgun.ts#AutoMovieArchetypeHandgun.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeHandgun.ts#AutoMovieArchetypeHandgun.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeHandgun.ts#AutoMovieArchetypeHandgun.create #75eb033 Opened the function, createHandgunArchetype, the three handgun declarations with hold, sights and lock, sumDrawnSizes, scaleDrawnSize and AutoMovieArchetype.compile. -->

A hand-held screen prop in one of four frames, declared for virtual scenes.

The method calls `packages/archetypes/src/internal/stage-mechanisms/createHandgunArchetype.ts#createHandgunArchetype`. Frame, record, sights and free sizes are settled by `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) from `HANDGUN_BANDS`, `HANDGUN_MODELS`, `HANDGUN_SIGHTS` and `HANDGUN_UNITS` (data), and the loaded figure is a lookup in `HANDGUN_AMMUNITION`. One of `declarePistol`, `declareRevolver` or `declareFlintlockPistol` in `internal/firearm-geometry` declares the model with `declareHandgunHold`, `declareHandgunSights` and `declareFlintlock`. Placements and the recorded mass that depend on drawn values go through `sumDrawnSizes.ts#sumDrawnSizes` or `scaleDrawnSize.ts#scaleDrawnSize`, both calls of `AutoMovieCoreModelCompiler.derive` (model compiler). `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` finishes with `AutoMovieCoreModelCompiler.compile` and returns `AutoMovieArchetype.IConstruction`.
