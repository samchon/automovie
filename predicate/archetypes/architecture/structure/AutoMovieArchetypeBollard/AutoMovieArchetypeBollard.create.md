# packages/archetypes/src/architecture/structure/AutoMovieArchetypeBollard.ts#AutoMovieArchetypeBollard.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeBollard.ts#AutoMovieArchetypeBollard.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeBollard.ts#AutoMovieArchetypeBollard.create #9956895 Opened the function, createBollardArchetype, drawStreetFixture, declareBollard, the bollard's bands and models and the archetype compile path. -->

`create` is an archetype family. It declares a steel pipe bollard: one upright cylinder standing on the origin, the `post` and `top` sites, its mass and materials. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/street-fixtures/createBollardArchetype.ts#createBollardArchetype`, which names the kind and calls:

- `packages/archetypes/src/internal/street-fixtures/drawStreetFixture.ts#drawStreetFixture`, which holds the choice of read model and hands `STREET_FIXTURE_BANDS`, `STREET_FIXTURE_MODELS` and `STREET_FIXTURE_UNITS` to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler). The bollard's height band and each pipe's diameter and mass are read figures, converted from inches and pounds by fixed factors.
- `packages/archetypes/src/internal/street-fixtures/declareBollard.ts#declareBollard`, which builds the declaration from the drawn height, diameter and mass.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

`STREET_FIXTURE_BANDS` is data recorded by `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres` and `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.of`, which only store each range through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`. `AutoMovieCoreCompiledModel.prepare` is `packages/core/src/model/AutoMovieCoreCompiledModel.ts#AutoMovieCoreCompiledModel.prepare` and belongs to the model compiler.

The compiler's side of each call: `draw` runs `packages/core/src/internal/model-compiler/drawModel.ts#drawModel`, `compile` runs `packages/core/src/internal/model-compiler/compileModelDeclaration.ts#compileModelDeclaration`, and `prepare` returns the reader of `packages/core/src/internal/model-compiler/pose/prepareCompiledModel.ts#prepareCompiledModel`, asked once for its `pose` at rest. `derive` runs `packages/core/src/internal/model-compiler/deriveModelDimension.ts#deriveModelDimension`, which uses `packages/core/src/internal/model-compiler/collectModelLawDimensions.ts#collectModelLawDimensions` and `packages/core/src/internal/model-compiler/evaluateModelLaw.ts#evaluateModelLaw`. The bands cite `STREET_FIXTURE_BOLLARD`; the other source strings of the shared tables are text only.

The shaft's radius follows from the pipe's diameter. `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` computes it from the law the declaration states. The mesh, the placement, the mass properties and the site frames are computed by the model compiler.
