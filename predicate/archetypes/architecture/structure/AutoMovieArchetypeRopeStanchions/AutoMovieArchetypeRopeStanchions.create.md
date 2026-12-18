# packages/archetypes/src/architecture/structure/AutoMovieArchetypeRopeStanchions.ts#AutoMovieArchetypeRopeStanchions.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeRopeStanchions.ts#AutoMovieArchetypeRopeStanchions.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeRopeStanchions.ts#AutoMovieArchetypeRopeStanchions.create #8f286b7 Opened the function, createRopeStanchionsArchetype, declareRopeStanchions, OBSTACLE_BANDS, ROPE_STANCHIONS_BASE_THICKNESS and the archetype compile path. -->

`create` is an archetype family. It declares two stanchions on round bases and a straight rope between them, three bar sites, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/mounted-fixtures/createRopeStanchionsArchetype.ts#createRopeStanchionsArchetype`, which states the units and the draw over the rope's bands and calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the dimensions.
- `packages/archetypes/src/internal/mounted-fixtures/declareRopeStanchions.ts#declareRopeStanchions`, which builds the declaration. The posts' places, the radii, the post's height over its base, the rope's hang, the bar sites' height and the rope's grip length are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The base's thickness is an authored constant. The part places, site frames and mass properties are computed by the model compiler.
