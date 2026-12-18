# packages/archetypes/src/architecture/structure/AutoMovieArchetypeLadder.ts#AutoMovieArchetypeLadder.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeLadder.ts#AutoMovieArchetypeLadder.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeLadder.ts#AutoMovieArchetypeLadder.create #458198f Opened the function, createLadderArchetype, declareLadder, the ladder's bands, units, rung limit, lean angle and source texts and the archetype compile path. -->

`create` is an archetype family for an upright or leaning aluminium ladder: two rails, a course of rungs, a grip site on each rung and rail. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/building-access/createLadderArchetype.ts#createLadderArchetype`, which defaults the rung count to ten and calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler, `packages/core/src/internal/model-compiler/drawModel.ts#drawModel`), choosing by kind between the rows of `packages/archetypes/src/internal/building-access/LADDER_BANDS.ts#LADDER_BANDS` in the units of `packages/archetypes/src/internal/building-access/LADDER_UNITS.ts#LADDER_UNITS`.
- `packages/archetypes/src/internal/building-access/declareLadder.ts#declareLadder`, which states the rails, one rung and its course, and the sites. It states the rail length, the radius, the rails' sides, the rung ends and the turn of the course's frame as laws of the drawn figures.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (`packages/core/src/internal/model-compiler/compileModelDeclaration.ts#compileModelDeclaration`). The constructed archetype takes a reader from `packages/core/src/model/AutoMovieCoreCompiledModel.ts#AutoMovieCoreCompiledModel.prepare` (`packages/core/src/internal/model-compiler/pose/prepareCompiledModel.ts#prepareCompiledModel`), unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The bands are data recorded by `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.of` and `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres`, which only store a range through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`. The leaning pitch is one fixed constant, the arccosine of one quarter.

The laws are evaluated by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (`packages/core/src/internal/model-compiler/deriveModelDimension.ts#deriveModelDimension`, with `packages/core/src/internal/model-compiler/collectModelLawDimensions.ts#collectModelLawDimensions` and `packages/core/src/internal/model-compiler/evaluateModelLaw.ts#evaluateModelLaw`). The leaning frames, the rung places, the meshes, the mass and the site frames are computed by the model compiler.
