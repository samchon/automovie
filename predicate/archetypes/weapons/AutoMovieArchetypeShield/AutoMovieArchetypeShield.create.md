# packages/archetypes/src/weapons/AutoMovieArchetypeShield.ts#AutoMovieArchetypeShield.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeShield.ts#AutoMovieArchetypeShield.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeShield.ts#AutoMovieArchetypeShield.create #dfbd1ea Opened the function, createShieldArchetype, declareShield, its data tables and AutoMovieArchetype.compile. -->

A round foam, wooden or plate board prop with a boss and grip, optionally a forearm loop.

It delegates to `packages/archetypes/src/internal/stage-prop-geometry/createShieldArchetype.ts#createShieldArchetype`, where `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) settles the kind, any catalogued record and the free size from `SHIELD_BANDS`, `SHIELD_MODELS` and `SHIELD_UNITS` (data). `declareShield.ts#declareShield` declares board, boss, grip bar, straps and sites; its radius and each placement that is a share of the drawn diameter come from `AutoMovieCoreModelCompiler.derive` (model compiler), and the rest uses stored constants and mirrored signs. `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` finishes with `AutoMovieCoreModelCompiler.compile`, returning `AutoMovieArchetype.IConstruction`.
