# packages/archetypes/src/architecture/structure/AutoMovieArchetypeCrosstie.ts#AutoMovieArchetypeCrosstie.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeCrosstie.ts#AutoMovieArchetypeCrosstie.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeCrosstie.ts#AutoMovieArchetypeCrosstie.create #cd35f0e Opened the function, createCrosstieArchetype, declareCrosstie, the tie's sizes, choices type, bands and source text, and the archetype compile path. -->

`create` is an archetype family for a sawn railway tie lying across the approach: one box on the ground, its `top` surface and `edge` ledge sites, its mass and its wood material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/mounted-fixtures/createCrosstieArchetype.ts#createCrosstieArchetype`, which picks the section and length options and calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), with the mass band of `packages/archetypes/src/internal/outdoor-structures/OBSTACLE_BANDS.ts#OBSTACLE_BANDS` and the read sizes of `packages/archetypes/src/internal/mounted-fixtures/TIE_SIZES.ts#TIE_SIZES`. It runs `packages/core/src/internal/model-compiler/drawModel.ts#drawModel`.
- `packages/archetypes/src/internal/mounted-fixtures/declareCrosstie.ts#declareCrosstie`, which builds the declaration from the drawn length, height, width and mass without computing any figure.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile`, running `packages/core/src/internal/model-compiler/compileModelDeclaration.ts#compileModelDeclaration`. The constructed archetype takes a reader from `packages/core/src/model/AutoMovieCoreCompiledModel.ts#AutoMovieCoreCompiledModel.prepare`, which returns the reader of `packages/core/src/internal/model-compiler/pose/prepareCompiledModel.ts#prepareCompiledModel`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

`OBSTACLE_BANDS` is data recorded by `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.of` and `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres`, which only store a range through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`. The tie's sizes are its cited inch and foot figures, converted by fixed unit factors.

The mesh, the placement on the ground, the mass properties and the site frames are computed by the model compiler.
