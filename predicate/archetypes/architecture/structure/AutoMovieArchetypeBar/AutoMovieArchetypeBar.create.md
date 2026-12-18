# packages/archetypes/src/architecture/structure/AutoMovieArchetypeBar.ts#AutoMovieArchetypeBar.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeBar.ts#AutoMovieArchetypeBar.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeBar.ts#AutoMovieArchetypeBar.create #cf70ce9 Opened the function, createBarArchetype, declareBar, the bar's bands, walls, units, wall gap and source texts and the archetype compile path. -->

`create` is an archetype family for a level round bar held at both ends: a high bar, a wall grab bar or a handrail, with one `bar` grip site, its mass and steel material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/mounted-fixtures/createBarArchetype.ts#createBarArchetype`, whose local `option` only pairs a kind's bands with its walls, and which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler, `packages/core/src/internal/model-compiler/drawModel.ts#drawModel`), choosing kind and wall from `packages/archetypes/src/internal/mounted-fixtures/BAR_BANDS.ts#BAR_BANDS` and `packages/archetypes/src/internal/mounted-fixtures/BAR_WALLS.ts#BAR_WALLS` in the units of `packages/archetypes/src/internal/mounted-fixtures/BAR_UNITS.ts#BAR_UNITS`.
- `packages/archetypes/src/internal/mounted-fixtures/declareBar.ts#declareBar`, which builds the rod, its two posts or wall stubs and the grip. It states the radius, the rod's level and ends and the wall behind a grab bar as laws of the drawn figures and `packages/archetypes/src/internal/mounted-fixtures/BAR_GAP.ts#BAR_GAP`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (`packages/core/src/internal/model-compiler/compileModelDeclaration.ts#compileModelDeclaration`). The constructed archetype takes a reader from `packages/core/src/model/AutoMovieCoreCompiledModel.ts#AutoMovieCoreCompiledModel.prepare` (`packages/core/src/internal/model-compiler/pose/prepareCompiledModel.ts#prepareCompiledModel`), unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The bands are data recorded by `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres` and `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.of`, which only store a range through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`.

The laws are evaluated by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (`packages/core/src/internal/model-compiler/deriveModelDimension.ts#deriveModelDimension`, with `packages/core/src/internal/model-compiler/collectModelLawDimensions.ts#collectModelLawDimensions` and `packages/core/src/internal/model-compiler/evaluateModelLaw.ts#evaluateModelLaw`). The meshes, the joins to the floor or wall, the mass properties and the grip frame are computed by the model compiler.
