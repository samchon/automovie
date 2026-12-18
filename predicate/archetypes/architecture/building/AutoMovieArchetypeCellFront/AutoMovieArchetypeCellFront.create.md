# packages/archetypes/src/architecture/building/AutoMovieArchetypeCellFront.ts#AutoMovieArchetypeCellFront.create

## @evidence ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeCellFront.ts#AutoMovieArchetypeCellFront.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeCellFront.ts#AutoMovieArchetypeCellFront.create #2e0bbf6 Opened the public file, createCellFrontArchetype, declareCellFront, its bands and estimate, the line course contract with placeModelLine, and the archetype compile path. -->

`create` is an archetype of a cell's barred front. It declares one upright round bar and one flat bar, their repeats across the width and up the height, a `bar` hold on every upright, mass per bar and steel. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/mounted-fixtures/createCellFrontArchetype.ts#createCellFrontArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values, refuses a width too narrow for two bars and draws the rest.
- `packages/archetypes/src/internal/mounted-fixtures/declareCellFront.ts#declareCellFront`, which gives the bar's radius and back face and both repeat lengths as laws of `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). It states no count: the compiler places as many bars as fit at the spacing and as many flat bars as start a brace below the ceiling. Each flat bar is a plate that the compiler runs from the first bar's outer face to the last's.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The counts, copies, anchors, meshes and mass properties are computed by the model compiler.
