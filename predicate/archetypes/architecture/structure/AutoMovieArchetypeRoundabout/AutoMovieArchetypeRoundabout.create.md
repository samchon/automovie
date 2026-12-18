# packages/archetypes/src/architecture/structure/AutoMovieArchetypeRoundabout.ts#AutoMovieArchetypeRoundabout.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeRoundabout.ts#AutoMovieArchetypeRoundabout.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeRoundabout.ts#AutoMovieArchetypeRoundabout.create #278985f Opened the function, createRoundaboutArchetype, declareRoundabout, the deck thickness, the roundabout's bands, units and estimate source and the archetype compile path. -->

`create` is an archetype family for a playground roundabout's fixed part: the spindle under the deck and the `ground` square riders use, its mass and steel. The turning disc is another function. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/mounted-fixtures/createRoundaboutArchetype.ts#createRoundaboutArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler, `packages/core/src/internal/model-compiler/drawModel.ts#drawModel`) with `packages/archetypes/src/internal/mounted-fixtures/ROUNDABOUT_BANDS.ts#ROUNDABOUT_BANDS` and `packages/archetypes/src/internal/mounted-fixtures/ROUNDABOUT_UNITS.ts#ROUNDABOUT_UNITS`. Each band is a provisional estimate.
- `packages/archetypes/src/internal/mounted-fixtures/declareRoundabout.ts#declareRoundabout`, which builds the declaration with the deck thickness `packages/archetypes/src/internal/mounted-fixtures/ROUNDABOUT_DECK.ts#ROUNDABOUT_DECK`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (`packages/core/src/internal/model-compiler/compileModelDeclaration.ts#compileModelDeclaration`). The constructed archetype takes a reader from `packages/core/src/model/AutoMovieCoreCompiledModel.ts#AutoMovieCoreCompiledModel.prepare` (`packages/core/src/internal/model-compiler/pose/prepareCompiledModel.ts#prepareCompiledModel`), unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The bands are data recorded by `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres` and `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.of`, which only store a range through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`.

The spindle's top under the deck and the side of the ground square are laws of the drawn height and radius, evaluated by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (`packages/core/src/internal/model-compiler/deriveModelDimension.ts#deriveModelDimension`, with `packages/core/src/internal/model-compiler/collectModelLawDimensions.ts#collectModelLawDimensions` and `packages/core/src/internal/model-compiler/evaluateModelLaw.ts#evaluateModelLaw`). The mesh, the mass properties and the site frame are computed by the model compiler.
