# packages/archetypes/src/architecture/structure/AutoMovieArchetypeSignPost.ts#AutoMovieArchetypeSignPost.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeSignPost.ts#AutoMovieArchetypeSignPost.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeSignPost.ts#AutoMovieArchetypeSignPost.create #211c551 Opened the function, createSignPostArchetype, drawStreetFixture, declareSignPost, the sign's models and the archetype compile path. -->

`create` is an archetype family that declares a STOP sign: a square post, an octagonal blank extruded to a stated thickness and hung on the post's front, a `face` surface and a `post` grip, the mass and materials. No motion is stated. The result is `AutoMovieArchetype.IConstruction`.

`packages/archetypes/src/internal/street-fixtures/createSignPostArchetype.ts#createSignPostArchetype` calls, in order:

- `packages/archetypes/src/internal/street-fixtures/drawStreetFixture.ts#drawStreetFixture`, which offers the `STREET_FIXTURE_MODELS` sign sides to `AutoMovieCoreModelCompiler.draw` (model compiler);
- `packages/archetypes/src/internal/street-fixtures/declareSignPost.ts#declareSignPost`, which states the octagon as one elliptic arc of eight flats;
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which calls `AutoMovieCoreModelCompiler.compile` (model compiler) and reads the rest pose through `AutoMovieCoreCompiledModel.prepare`, `readArchetypeOperation` and `createArchetypeBody`.

Behind these, `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres`, `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.of` and `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand` only record the sign post's ranges. `packages/core/src/model/AutoMovieCoreCompiledModel.ts#AutoMovieCoreCompiledModel.prepare` belongs to the model compiler; `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody` read and copy what it computed. The blank's thickness is a stated estimate.

The three public compiler calls and `derive` continue in core: `packages/core/src/internal/model-compiler/drawModel.ts#drawModel` draws; `packages/core/src/internal/model-compiler/compileModelDeclaration.ts#compileModelDeclaration` compiles; `packages/core/src/internal/model-compiler/pose/prepareCompiledModel.ts#prepareCompiledModel` makes the reader whose `pose` is taken at rest; and `packages/core/src/internal/model-compiler/deriveModelDimension.ts#deriveModelDimension` evaluates a law with `packages/core/src/internal/model-compiler/collectModelLawDimensions.ts#collectModelLawDimensions` and `packages/core/src/internal/model-compiler/evaluateModelLaw.ts#evaluateModelLaw`. The post and sign figures are read at `STREET_FIXTURE_POST` and `STREET_FIXTURE_SIGN`.

The octagon's radius, the post's full height up to the sign's top and the grip's middle depend on the drawn height and sign side. Each is computed by `AutoMovieCoreModelCompiler.derive` from a declared law. The arc's corners, the extrusion, placement, site frames and mass properties are computed by the model compiler.
