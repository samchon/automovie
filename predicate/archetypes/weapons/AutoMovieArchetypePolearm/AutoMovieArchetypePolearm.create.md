# packages/archetypes/src/weapons/AutoMovieArchetypePolearm.ts#AutoMovieArchetypePolearm.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypePolearm.ts#AutoMovieArchetypePolearm.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypePolearm.ts#AutoMovieArchetypePolearm.create #c9acbf7 Opened the function, createPolearmArchetype, declarePolearm, its data tables and AutoMovieArchetype.compile. -->

A long shaft prop, bare or capped with a flat head.

The method calls `packages/archetypes/src/internal/stage-prop-geometry/createPolearmArchetype.ts#createPolearmArchetype`, whose kind, head record and band draw is `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) over `POLEARM_BANDS`, `POLEARM_MODELS` and `POLEARM_UNITS` (data). In `declarePolearm.ts#declarePolearm`, the shaft radius, the fixed-overall shaft length, the mass shares of head and shaft and the head's thickness are each evaluated by `AutoMovieCoreModelCompiler.derive` (model compiler); everything else is declared geometry and sites. `AutoMovieArchetype.compile` calls `AutoMovieCoreModelCompiler.compile` and returns `AutoMovieArchetype.IConstruction`.
