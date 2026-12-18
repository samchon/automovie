# packages/archetypes/src/architecture/structure/AutoMovieArchetypeSeesaw.ts#AutoMovieArchetypeSeesaw.beam

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeSeesaw.ts#AutoMovieArchetypeSeesaw.beam

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeSeesaw.ts#AutoMovieArchetypeSeesaw.beam #acc5f5d Opened the function, beamSeesawArchetype, declareSeesawBeam, the seat, rise and handle constants, requireStockArchetype and the archetype compile path. -->

`beam` is an archetype family for a seesaw's rocking beam about its pivot: the plank, two handle bars, two seat sites and four hand sites, mass and steel. It takes the beam length the post's model already holds, states no motion and returns `AutoMovieArchetype`.

It calls `packages/archetypes/src/internal/mounted-fixtures/beamSeesawArchetype.ts#beamSeesawArchetype`, which calls:

- `packages/archetypes/src/internal/mounted-fixtures/declareSeesawBeam.ts#declareSeesawBeam`, which builds the declaration with `packages/archetypes/src/internal/mounted-fixtures/SEESAW_SEAT.ts#SEESAW_SEAT`, `packages/archetypes/src/internal/mounted-fixtures/SEESAW_RISE.ts#SEESAW_RISE` and `packages/archetypes/src/internal/mounted-fixtures/SEESAW_HANDLE.ts#SEESAW_HANDLE`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler, `packages/core/src/internal/model-compiler/compileModelDeclaration.ts#compileModelDeclaration`). The constructed archetype takes a reader from `packages/core/src/model/AutoMovieCoreCompiledModel.ts#AutoMovieCoreCompiledModel.prepare` (`packages/core/src/internal/model-compiler/pose/prepareCompiledModel.ts#prepareCompiledModel`), unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
- `packages/archetypes/src/internal/seeded-parameters/requireStockArchetype.ts#requireStockArchetype`, which unwraps the compiled beam.

The beam's mass by its length and the places along it of the seats and handle bars are laws evaluated by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (`packages/core/src/internal/model-compiler/deriveModelDimension.ts#deriveModelDimension`, with `packages/core/src/internal/model-compiler/collectModelLawDimensions.ts#collectModelLawDimensions` and `packages/core/src/internal/model-compiler/evaluateModelLaw.ts#evaluateModelLaw`). The other sizes are fixed constants. The meshes, the mass properties and the site frames are computed by the model compiler.
