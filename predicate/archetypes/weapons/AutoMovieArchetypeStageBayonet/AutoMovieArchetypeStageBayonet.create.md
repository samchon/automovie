# packages/archetypes/src/weapons/AutoMovieArchetypeStageBayonet.ts#AutoMovieArchetypeStageBayonet.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageBayonet.ts#AutoMovieArchetypeStageBayonet.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageBayonet.ts#AutoMovieArchetypeStageBayonet.create #a95449a Opened the function, createStageBayonetArchetype, declareSocketBayonet, its three constant modules and AutoMovieArchetype.compile. -->

A fixed foam screen bayonet whose only input is its scene id.

The method forwards to `packages/archetypes/src/internal/stage-prop-geometry/createStageBayonetArchetype.ts#createStageBayonetArchetype`. That calls `packages/archetypes/src/internal/firearm-geometry/declareSocketBayonet.ts#declareSocketBayonet`, a declaration of parts, connections, three sites and mass from `STAGE_BAYONET_ESTIMATES`, `STAGE_BAYONET_MASS` and `LONG_GUN_BARREL_RADIUS` (data); its sums, halves and negations involve those stored constants alone. `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to `@automovie/core#AutoMovieCoreModelCompiler.compile` (model compiler) and returns `AutoMovieArchetype.IConstruction`.
