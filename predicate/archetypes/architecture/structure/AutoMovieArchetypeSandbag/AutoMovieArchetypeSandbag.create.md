# packages/archetypes/src/architecture/structure/AutoMovieArchetypeSandbag.ts#AutoMovieArchetypeSandbag.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeSandbag.ts#AutoMovieArchetypeSandbag.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeSandbag.ts#AutoMovieArchetypeSandbag.create #bb77942 Opened the function, createSandbagArchetype, declareSandbag, the bag's bands and source text and the archetype compile path. -->

`create` is an archetype family for a filled sandbag laid flat: one box with its `top` surface, its front `edge` ledge, a handle at each end, its mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/mounted-fixtures/createSandbagArchetype.ts#createSandbagArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler, `packages/core/src/internal/model-compiler/drawModel.ts#drawModel`) with the sandbag's bands of `packages/archetypes/src/internal/outdoor-structures/OBSTACLE_BANDS.ts#OBSTACLE_BANDS`. Its length, height and width are read figures of a laid bag in fixed shares of a foot, and its mass range is a provisional figure.
- `packages/archetypes/src/internal/mounted-fixtures/declareSandbag.ts#declareSandbag`, which builds the declaration from the drawn figures without computing any.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (`packages/core/src/internal/model-compiler/compileModelDeclaration.ts#compileModelDeclaration`). The constructed archetype takes a reader from `packages/core/src/model/AutoMovieCoreCompiledModel.ts#AutoMovieCoreCompiledModel.prepare` (`packages/core/src/internal/model-compiler/pose/prepareCompiledModel.ts#prepareCompiledModel`), unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

`OBSTACLE_BANDS` is data recorded by `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.of` and `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres`, which only store a range through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`.

The mesh, the placement on the ground, the mass properties and every site frame are computed by the model compiler.
