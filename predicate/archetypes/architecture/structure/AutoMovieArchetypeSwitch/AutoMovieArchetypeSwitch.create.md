# packages/archetypes/src/architecture/structure/AutoMovieArchetypeSwitch.ts#AutoMovieArchetypeSwitch.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeSwitch.ts#AutoMovieArchetypeSwitch.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeSwitch.ts#AutoMovieArchetypeSwitch.create #7f99c35 Opened the function, createSwitchArchetype, declareSwitch, the switch's bands, units, travel text and reach ranges and the archetype compile path. -->

`create` is an archetype family for a wall rocker switch or a round call button: a plate, a moving face, one `press` button joint, its mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/mounted-fixtures/createSwitchArchetype.ts#createSwitchArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler, `packages/core/src/internal/model-compiler/drawModel.ts#drawModel`), choosing by kind between the rows of `packages/archetypes/src/internal/mounted-fixtures/SWITCH_BANDS.ts#SWITCH_BANDS` in the units of `packages/archetypes/src/internal/mounted-fixtures/SWITCH_UNITS.ts#SWITCH_UNITS`. The mounting heights read `packages/archetypes/src/internal/building-access/ADA_RANGES.ts#ADA_RANGES`.
- `packages/archetypes/src/internal/mounted-fixtures/declareSwitch.ts#declareSwitch`, which states the plate, the face and the button joint. It states the plate's size around the face and the button's radius as laws of the drawn figures.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (`packages/core/src/internal/model-compiler/compileModelDeclaration.ts#compileModelDeclaration`). The constructed archetype takes a reader from `packages/core/src/model/AutoMovieCoreCompiledModel.ts#AutoMovieCoreCompiledModel.prepare` (`packages/core/src/internal/model-compiler/pose/prepareCompiledModel.ts#prepareCompiledModel`), unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The bands are data recorded by `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres` and `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.of`, which only store a range through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`.

The laws are evaluated by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (`packages/core/src/internal/model-compiler/deriveModelDimension.ts#deriveModelDimension`, with `packages/core/src/internal/model-compiler/collectModelLawDimensions.ts#collectModelLawDimensions` and `packages/core/src/internal/model-compiler/evaluateModelLaw.ts#evaluateModelLaw`). The meshes, the joint's frame and travel, and the mass properties are computed by the model compiler.
