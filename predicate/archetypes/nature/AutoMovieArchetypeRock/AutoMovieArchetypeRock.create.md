# packages/archetypes/src/nature/AutoMovieArchetypeRock.ts#AutoMovieArchetypeRock.create

## @evidence ../../../../packages/archetypes/src/nature/AutoMovieArchetypeRock.ts#AutoMovieArchetypeRock.create

<!-- @evidenceReview ../../../../packages/archetypes/src/nature/AutoMovieArchetypeRock.ts#AutoMovieArchetypeRock.create #a68e427 Opened the function, createRockArchetype, declareRock, ROCK_BANDS, ROCK_GRAVITY, ROCK_GRANITE, ROCK_WENTWORTH, ROCK_UNITS, deriveSeed and the archetype compile path. -->

`create` is an archetype family for a loose cobble or boulder. It declares one stone part, a sphere or a seeded convex stone, its ground connection, the cobble's `grip` or the boulder's `top` and `side` sites, and its density and stone surface. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/rock-geometry/createRockArchetype.ts#createRockArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the diameter and specific gravity from the class's bands.
- `packages/archetypes/src/internal/rock-geometry/declareRock.ts#declareRock`, which builds the declaration. The ball's radius and the density are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The irregular outline's seed is hashed from the model's seed by `packages/core/src/random/AutoMovieCoreRandom.ts#AutoMovieCoreRandom.deriveSeed`, which calls `packages/core/src/internal/counter-random/deriveSeed.ts#deriveSeed`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The class limits and granite's density are read constants. The stone mesh, the `top` and `side` places and the mass properties are computed by the model compiler.
