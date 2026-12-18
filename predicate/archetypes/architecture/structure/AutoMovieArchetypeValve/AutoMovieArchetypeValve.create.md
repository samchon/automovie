# packages/archetypes/src/architecture/structure/AutoMovieArchetypeValve.ts#AutoMovieArchetypeValve.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeValve.ts#AutoMovieArchetypeValve.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeValve.ts#AutoMovieArchetypeValve.create #c380887 Opened the function, createValve with its declaration and local corner anchor, the valve's band, models and units and the archetype compile path. -->

`create` is an archetype family for a gate valve on a pipe lying on the floor: pipe, bonnet, stem and a square handwheel rim, one `wheel` joint, its mass and steel. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/plumbing-fixtures/createValve.ts#createValve`, which holds the declaration itself and calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler, `packages/core/src/internal/model-compiler/drawModel.ts#drawModel`) with `packages/archetypes/src/internal/plumbing-fixtures/VALVE_BANDS.ts#VALVE_BANDS`, the two read valves of `packages/archetypes/src/internal/plumbing-fixtures/VALVE_MODELS.ts#VALVE_MODELS` and `packages/archetypes/src/internal/plumbing-fixtures/VALVE_UNITS.ts#VALVE_UNITS`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (`packages/core/src/internal/model-compiler/compileModelDeclaration.ts#compileModelDeclaration`). The constructed archetype takes a reader from `packages/core/src/model/AutoMovieCoreCompiledModel.ts#AutoMovieCoreCompiledModel.prepare` (`packages/core/src/internal/model-compiler/pose/prepareCompiledModel.ts#prepareCompiledModel`), unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The band is data recorded by `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.of`, which only stores the range through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`. The stub length, rim thickness and bonnet share are fixed estimates.

The pipe's axis, the handwheel's level and radius, the stub's ends and the bonnet and stem levels are laws of the model's figures, evaluated by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (`packages/core/src/internal/model-compiler/deriveModelDimension.ts#deriveModelDimension`, with `packages/core/src/internal/model-compiler/collectModelLawDimensions.ts#collectModelLawDimensions` and `packages/core/src/internal/model-compiler/evaluateModelLaw.ts#evaluateModelLaw`). The rim's corner frames, its four copies, the meshes, the joint and the mass properties are computed by the model compiler.
