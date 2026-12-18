# packages/archetypes/src/architecture/structure/AutoMovieArchetypeClimbingHold.ts#AutoMovieArchetypeClimbingHold.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeClimbingHold.ts#AutoMovieArchetypeClimbingHold.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeClimbingHold.ts#AutoMovieArchetypeClimbingHold.create #e122b36 Opened the function, createClimbingHoldArchetype, declareClimbingHold, the hold's bands, units and profile text and the archetype compile path. -->

`create` is an archetype family for a wall ledge a climber hooks and stands on: one box with its hooked lip `grip` and its `toe` surface, its mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/mounted-fixtures/createClimbingHoldArchetype.ts#createClimbingHoldArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler, `packages/core/src/internal/model-compiler/drawModel.ts#drawModel`) with `packages/archetypes/src/internal/mounted-fixtures/CLIMBING_HOLD_BANDS.ts#CLIMBING_HOLD_BANDS` and `packages/archetypes/src/internal/mounted-fixtures/CLIMBING_HOLD_UNITS.ts#CLIMBING_HOLD_UNITS`. Every band is a provisional authored range.
- `packages/archetypes/src/internal/mounted-fixtures/declareClimbingHold.ts#declareClimbingHold`, which builds the declaration from the drawn figures without computing any.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (`packages/core/src/internal/model-compiler/compileModelDeclaration.ts#compileModelDeclaration`). The constructed archetype takes a reader from `packages/core/src/model/AutoMovieCoreCompiledModel.ts#AutoMovieCoreCompiledModel.prepare` (`packages/core/src/internal/model-compiler/pose/prepareCompiledModel.ts#prepareCompiledModel`), unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The bands are data recorded by `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres` and `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.of`, which only store a range through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`.

The mesh, the placement against the wall, the mass properties and the site frames are computed by the model compiler.
