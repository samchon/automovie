# packages/archetypes/src/architecture/structure/AutoMovieArchetypeKerb.ts#AutoMovieArchetypeKerb.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeKerb.ts#AutoMovieArchetypeKerb.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeKerb.ts#AutoMovieArchetypeKerb.create #04fdd99 Opened the function, createKerb, declareKerb, the kerb's bands, units and three source texts and the archetype compile path. -->

`create` is an archetype family for one raised step, a road kerb unit or a free-standing step: one block with its `top` surface and front `edge` ledge, its mass and concrete material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/street-fixtures/createKerb.ts#createKerb`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler, `packages/core/src/internal/model-compiler/drawModel.ts#drawModel`), choosing by kind between the two rows of `packages/archetypes/src/internal/street-fixtures/KERB_BANDS.ts#KERB_BANDS`, in the units of `packages/archetypes/src/internal/street-fixtures/KERB_UNITS.ts#KERB_UNITS`. The bands hold read and provisional figures.
- `packages/archetypes/src/internal/street-fixtures/declareKerb.ts#declareKerb`, which builds the declaration from the drawn figures without computing any.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (`packages/core/src/internal/model-compiler/compileModelDeclaration.ts#compileModelDeclaration`). The constructed archetype takes a reader from `packages/core/src/model/AutoMovieCoreCompiledModel.ts#AutoMovieCoreCompiledModel.prepare` (`packages/core/src/internal/model-compiler/pose/prepareCompiledModel.ts#prepareCompiledModel`), unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

`KERB_BANDS` is data recorded by `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres` and `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.of`, which only store a range through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`.

The mesh, the placement on the ground, the mass properties and the site frames are computed by the model compiler.
