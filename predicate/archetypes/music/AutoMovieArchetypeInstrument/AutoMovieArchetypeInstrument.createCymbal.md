# packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createCymbal

## @evidence ../../../../packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createCymbal

<!-- @evidenceReview ../../../../packages/archetypes/src/music/AutoMovieArchetypeInstrument.ts#AutoMovieArchetypeInstrument.createCymbal #eddeabc Opened the function, the percussion createCymbal and the archetype compile path. -->

`createCymbal` is an archetype family. It declares a mounted crash cymbal: the plate, the bell, the mast, three repeated legs, the `edge` and `bell` surfaces and the mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` to `packages/archetypes/src/internal/percussion-geometry/createCymbal.ts#createCymbal`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), with no free dimension.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

Every figure in the declaration is a constant; the only arithmetic subtracts the constant plate thickness from the constant height and states the radius in inches. The repeated legs, the meshes, the mass properties and both site frames are computed by the model compiler.
