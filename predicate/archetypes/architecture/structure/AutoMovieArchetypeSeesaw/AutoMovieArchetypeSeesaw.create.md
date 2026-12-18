# packages/archetypes/src/architecture/structure/AutoMovieArchetypeSeesaw.ts#AutoMovieArchetypeSeesaw.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeSeesaw.ts#AutoMovieArchetypeSeesaw.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeSeesaw.ts#AutoMovieArchetypeSeesaw.create #6af3c90 Opened the function, createSeesawArchetype, declareSeesaw, the seesaw's bands, units and estimate source and the archetype compile path. -->

`create` is an archetype family for the fixed post of a playground seesaw: one box, the `ground` surface under the beam, its mass and steel. The rocking beam is another function. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/mounted-fixtures/createSeesawArchetype.ts#createSeesawArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler, `packages/core/src/internal/model-compiler/drawModel.ts#drawModel`) with `packages/archetypes/src/internal/mounted-fixtures/SEESAW_BANDS.ts#SEESAW_BANDS` and `packages/archetypes/src/internal/mounted-fixtures/SEESAW_UNITS.ts#SEESAW_UNITS`. Each band is a provisional estimate.
- `packages/archetypes/src/internal/mounted-fixtures/declareSeesaw.ts#declareSeesaw`, which builds the declaration from the drawn pivot height, beam length and mass without computing any figure.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (`packages/core/src/internal/model-compiler/compileModelDeclaration.ts#compileModelDeclaration`). The constructed archetype takes a reader from `packages/core/src/model/AutoMovieCoreCompiledModel.ts#AutoMovieCoreCompiledModel.prepare` (`packages/core/src/internal/model-compiler/pose/prepareCompiledModel.ts#prepareCompiledModel`), unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The bands are data recorded by `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres` and `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.of`, which only store a range through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`.

The mesh, the placement on the ground, the mass properties and the site frame are computed by the model compiler.
