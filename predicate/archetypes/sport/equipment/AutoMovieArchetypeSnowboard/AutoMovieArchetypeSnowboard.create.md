# packages/archetypes/src/sport/equipment/AutoMovieArchetypeSnowboard.ts#AutoMovieArchetypeSnowboard.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeSnowboard.ts#AutoMovieArchetypeSnowboard.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeSnowboard.ts#AutoMovieArchetypeSnowboard.create #69c39e9 Opened the function, createSnowboardArchetype, declareSnowboard, SNOWBOARD_SIZE, SNOWBOARD_FORM, AutoMovieArchetypeBand, createArchetypeBand and the archetype compile path. -->

A snowboard is declared as a deck lofted through five stated sections, a binding pad at each foot, sites for the deck, bindings and edges, and a mass. It states no motion and returns `AutoMovieArchetype.IConstruction` with mass as its only dimension.

`create` only calls `packages/archetypes/src/internal/sport-implements/createSnowboardArchetype.ts#createSnowboardArchetype`. Followed to the end:

- `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.of` and `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand` record the typical mass range, which `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) draws from.
- `packages/archetypes/src/internal/sport-implements/declareSnowboard.ts#declareSnowboard` builds the declaration. Section positions, half widths and the deck site's length are arithmetic on the constants in `SNOWBOARD_SIZE` and `SNOWBOARD_FORM` alone. No drawn value other than mass enters, so none of these changes with a body, a scene or a neighbour.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` gives the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The instance is prepared through `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The loft's mesh, its normals, the pads' seating and the inertia are computed by the model compiler.
