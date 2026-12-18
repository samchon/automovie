# packages/archetypes/src/archery/AutoMovieArchetypeArrow.ts#AutoMovieArchetypeArrow.create

## @evidence ../../../../packages/archetypes/src/archery/AutoMovieArchetypeArrow.ts#AutoMovieArchetypeArrow.create

<!-- @evidenceReview ../../../../packages/archetypes/src/archery/AutoMovieArchetypeArrow.ts#AutoMovieArchetypeArrow.create #a28737b Opened the function, createArrowArchetype, declareArrow, projectileFlight, its data tables and AutoMovieArchetype.compile. -->

A shaft-shaped inert screen prop with handling places at its lower end and marks at its upper end.

The function calls `packages/archetypes/src/internal/archery-arrow/createArrowArchetype.ts#createArrowArchetype`. It resolves one of two catalogued records and its free sizes with `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) from `ARROW_MODELS`, `ARROW_BANDS` and `ARROW_UNITS` (data). `declareArrow.ts#declareArrow` declares one cylinder and its contacts, taking the radius from `AutoMovieCoreModelCompiler.derive` (model compiler) and handing it to `stage-prop-geometry/projectileFlight.ts#projectileFlight`, which returns the flight record using the same operation for its area. `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` completes it through `AutoMovieCoreModelCompiler.compile` and returns `AutoMovieArchetype.IConstruction`.
