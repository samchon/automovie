# packages/archetypes/src/gym/AutoMovieArchetypeBench.ts#AutoMovieArchetypeBench.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeBench.ts#AutoMovieArchetypeBench.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeBench.ts#AutoMovieArchetypeBench.create #c55198b Opened the function, createBenchArchetype, declareBench, BENCH_BANDS, BENCH_UNITS, BENCH_PAD, BENCH_LEG, BENCH_INSET, BENCH_SEAT and the archetype compile path. -->

`create` is an archetype family. It declares a flat weight bench: the padded top, four legs, the `surface`, `seat` and `edge` contacts and the mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/load-models/createBenchArchetype.ts#createBenchArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which takes the flat bench's bands from `BENCH_BANDS` and draws length, width, height and mass in the units of `BENCH_UNITS`.
- `packages/archetypes/src/internal/load-models/declareBench.ts#declareBench`, which builds the declaration and calls no function. Its arithmetic only turns the constant leg radius and inset toward each corner and halves the constant `BENCH_SEAT`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

Each leg's foot, cast down from under the pad to the floor, the pad's height, the meshes, the mass properties and the site frames are computed by the model compiler.
