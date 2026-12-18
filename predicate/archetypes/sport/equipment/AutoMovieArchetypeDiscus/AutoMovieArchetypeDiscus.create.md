# packages/archetypes/src/sport/equipment/AutoMovieArchetypeDiscus.ts#AutoMovieArchetypeDiscus.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeDiscus.ts#AutoMovieArchetypeDiscus.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeDiscus.ts#AutoMovieArchetypeDiscus.create #10bc181 Opened the function, createDiscusArchetype, declareDiscus, DISCUS_BANDS, DISCUS_UNITS and the archetype compile path. -->

A discus is declared by this archetype family as a flat cylinder lying on the floor, with a `grip` hooked over its thickness, a `rim` ledge and its mass. The function states no motion; its result is `AutoMovieArchetype.IConstruction`.

`create` only calls `packages/archetypes/src/internal/sport-implements/createDiscusArchetype.ts#createDiscusArchetype`. Followed to the end:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` belongs to the model compiler. It resolves the men's or women's category and draws diameter, thickness and mass from `DISCUS_BANDS` in `DISCUS_UNITS`, both data of the family.
- `packages/archetypes/src/internal/sport-implements/declareDiscus.ts#declareDiscus` builds the declaration. The radius and the ledge's length, a quarter of the diameter, come from `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) under stated laws. The thickness passes through as height and aperture.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` passes the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). Construction of the returned object goes through `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

Vertices, the disc's seating on the floor, the rim's and grip's frames and the inertia are all results of the model compiler.
