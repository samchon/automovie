# packages/archetypes/src/gym/AutoMovieArchetypePlyoBox.ts#AutoMovieArchetypePlyoBox.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypePlyoBox.ts#AutoMovieArchetypePlyoBox.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypePlyoBox.ts#AutoMovieArchetypePlyoBox.create #d79a67f Opened the function, createPlyoBoxArchetype, declarePlyoBox, PLYO_BOX_BANDS, PLYO_BOX_UNITS and the archetype compile path. -->

`create` is an archetype family. It declares a plyometric box: one wooden box on the floor, the `surface` on its top, the mass and the wood it rests on. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/training-apparatus/createPlyoBoxArchetype.ts#createPlyoBoxArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which takes the wooden box's bands from `PLYO_BOX_BANDS` and draws height, width, depth and mass in the units of `PLYO_BOX_UNITS`.
- `packages/archetypes/src/internal/training-apparatus/declarePlyoBox.ts#declarePlyoBox`, which builds the declaration from those values and calls no function.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The mesh, the box's placement on the floor, the mass properties and the surface frame are computed by the model compiler.
