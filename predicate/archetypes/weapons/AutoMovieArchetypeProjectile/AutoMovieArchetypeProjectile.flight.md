# packages/archetypes/src/weapons/AutoMovieArchetypeProjectile.ts#AutoMovieArchetypeProjectile.flight

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeProjectile.ts#AutoMovieArchetypeProjectile.flight

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeProjectile.ts#AutoMovieArchetypeProjectile.flight #1cf8821 Opened the function, projectileFlight, its coefficient table and the Core law evaluator. -->

A reader of the flight record a launched prop's body carries: drag coefficient, reference area and restitution, each present only for the kinds whose table holds it. It returns `IFlightResult` and integrates no path.

The method forwards to `packages/archetypes/src/internal/stage-prop-geometry/projectileFlight.ts#projectileFlight`. That function selects stored coefficients from `PROJECTILE_FLIGHT` (data) by kind. Its one quantity that depends on the given radius, the circle's area, is written as a law and evaluated by `@automovie/core#AutoMovieCoreModelCompiler.derive` (model compiler).
