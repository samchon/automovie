# packages/archetypes/src/gym/AutoMovieArchetypeSpringboard.ts#AutoMovieArchetypeSpringboard.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeSpringboard.ts#AutoMovieArchetypeSpringboard.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeSpringboard.ts#AutoMovieArchetypeSpringboard.create #747f86d Opened the function, createSpringboardArchetype, declareSpringboard, SPRINGBOARD_BANDS, SPRINGBOARD_UNITS and the archetype compile path. -->

`create` is an archetype family. It declares a vault springboard: one board on the floor, its top `surface` and its mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/training-apparatus/createSpringboardArchetype.ts#createSpringboardArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws length, width, height and mass from `SPRINGBOARD_BANDS` in the units of `SPRINGBOARD_UNITS`.
- `packages/archetypes/src/internal/training-apparatus/declareSpringboard.ts#declareSpringboard`, which builds the declaration from those values and calls no function.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The mesh, the board's placement on the floor, the mass properties and the surface frame are computed by the model compiler.
