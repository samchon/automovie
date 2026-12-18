# packages/archetypes/src/architecture/structure/AutoMovieArchetypeRoundabout.ts#AutoMovieArchetypeRoundabout.disc

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeRoundabout.ts#AutoMovieArchetypeRoundabout.disc

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeRoundabout.ts#AutoMovieArchetypeRoundabout.disc #c628943 Opened the function, discRoundaboutArchetype, declareRoundaboutDisc, the deck, bar and inboard constants, requireStockArchetype and the archetype compile path. -->

`disc` is an archetype family for the turning deck of a roundabout: a platform, one upright post copied round a circle with a grip site each, the `platform` surface, mass and steel. It takes the radius and height the base model holds, states no motion and returns `AutoMovieArchetype`.

It calls `packages/archetypes/src/internal/mounted-fixtures/discRoundaboutArchetype.ts#discRoundaboutArchetype`, which calls:

- `packages/archetypes/src/internal/mounted-fixtures/declareRoundaboutDisc.ts#declareRoundaboutDisc`, which builds the declaration with `packages/archetypes/src/internal/mounted-fixtures/ROUNDABOUT_DECK.ts#ROUNDABOUT_DECK`, `packages/archetypes/src/internal/mounted-fixtures/ROUNDABOUT_BAR.ts#ROUNDABOUT_BAR` and `packages/archetypes/src/internal/mounted-fixtures/ROUNDABOUT_INBOARD.ts#ROUNDABOUT_INBOARD`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler, `packages/core/src/internal/model-compiler/compileModelDeclaration.ts#compileModelDeclaration`). The constructed archetype takes a reader from `packages/core/src/model/AutoMovieCoreCompiledModel.ts#AutoMovieCoreCompiledModel.prepare` (`packages/core/src/internal/model-compiler/pose/prepareCompiledModel.ts#prepareCompiledModel`), unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
- `packages/archetypes/src/internal/seeded-parameters/requireStockArchetype.ts#requireStockArchetype`, which unwraps the compiled deck.

The deck's mass by its area, the posts' reach inside the rim and the width of the platform surface are laws of the radius, evaluated by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (`packages/core/src/internal/model-compiler/deriveModelDimension.ts#deriveModelDimension`, with `packages/core/src/internal/model-compiler/collectModelLawDimensions.ts#collectModelLawDimensions` and `packages/core/src/internal/model-compiler/evaluateModelLaw.ts#evaluateModelLaw`). The circle of copies, the meshes, the mass properties and the site frames are computed by the model compiler.
