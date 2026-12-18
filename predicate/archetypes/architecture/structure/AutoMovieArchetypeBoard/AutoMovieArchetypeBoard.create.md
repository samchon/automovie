# packages/archetypes/src/architecture/structure/AutoMovieArchetypeBoard.ts#AutoMovieArchetypeBoard.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeBoard.ts#AutoMovieArchetypeBoard.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeBoard.ts#AutoMovieArchetypeBoard.create #ae6712e Opened the function, createBoardArchetype, declareBoard, BOARD_BANDS, BOARD_SIZES, sizedBoardDimensions, BOARD_NAMES, BOARD_ESTIMATES and the archetype compile path. -->

`create` is an archetype family of three kinds. It declares a whiteboard, blackboard or notice board in a standard size, with the `face` surface and a writing board's tray and `tray` ledge, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/mounted-fixtures/createBoardArchetype.ts#createBoardArchetype`, which states the kind and size choices over `BOARD_BANDS` and `BOARD_SIZES` and calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the dimensions and the size.
- `packages/archetypes/src/internal/mounted-fixtures/declareBoard.ts#declareBoard`, which builds the declaration. It passes the drawn values through and computes none.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

`BOARD_SIZES` is a table: `packages/archetypes/src/internal/mounted-fixtures/sizedBoardDimensions.ts#sizedBoardDimensions` converts each kind's catalogue inches into metres once, when the module loads. The part places and mass properties are computed by the model compiler.
