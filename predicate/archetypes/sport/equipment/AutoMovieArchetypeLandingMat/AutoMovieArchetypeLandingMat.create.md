# packages/archetypes/src/sport/equipment/AutoMovieArchetypeLandingMat.ts#AutoMovieArchetypeLandingMat.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeLandingMat.ts#AutoMovieArchetypeLandingMat.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeLandingMat.ts#AutoMovieArchetypeLandingMat.create #c83b97a Opened the function, createLandingMatArchetype, declareLandingMat, LANDING_MAT_BANDS, LANDING_MAT_LAYOUTS, LANDING_MAT_UNITS, AutoMovieArchetypeBand, createArchetypeBand and the archetype compile path. -->

A landing mat is declared as one foam box on the floor with its top as a `surface` site and a mass. It states no motion and no response to a landing. The return is `AutoMovieArchetype.IConstruction`.

`create` only calls `packages/archetypes/src/internal/sport-implements/createLandingMatArchetype.ts#createLandingMatArchetype`. Followed to the end:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) resolves the kind and, for a pole vault mat, the layout, whose length `LANDING_MAT_LAYOUTS` states. It draws the remaining dimensions from `LANDING_MAT_BANDS` in `LANDING_MAT_UNITS`, recorded through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`.
- `packages/archetypes/src/internal/sport-implements/declareLandingMat.ts#declareLandingMat` builds the declaration by passing the drawn length, width, height and mass straight through. It does no arithmetic.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` gives it to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler); the instance is built through `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

Seating the bed on the floor and its inertia are model compiler results.
