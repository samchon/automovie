# packages/archetypes/src/props/equipment/AutoMovieArchetypeChessBoard.ts#AutoMovieArchetypeChessBoard.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeChessBoard.ts#AutoMovieArchetypeChessBoard.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeChessBoard.ts#AutoMovieArchetypeChessBoard.create #e33b5d6 Opened the function, createChessBoardArchetype, the board, file and rank tables, readArchetypeOperation and AutoMovieArchetype.compile. -->

A fixed chessboard family. It declares a wooden slab, its printable `top` surface and a socket for each of the sixty-four squares, and returns the compiled `AutoMovieArchetype`. It places no pieces and moves nothing.

The method calls `packages/archetypes/src/internal/handheld-accessories/createChessBoardArchetype.ts#createChessBoardArchetype`. That function takes `CHESS_BOARD`, `CHESS_BOARD_FILES` and `CHESS_BOARD_RANKS` as data, compiles through `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` and `@automovie/core#AutoMovieCoreModelCompiler.compile` (model compiler), and unwraps with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation`. Its arithmetic, the board's side and each square's centre from the corner, uses only the constants of `CHESS_BOARD` and the square's index, so no argument, body or scene can change it. The slab, anchors, frames and mass properties are computed by the compiler.

When the board compiles, the archetype constructor takes all sixty-five contacts as they stand in the rest pose of the reader from `AutoMovieCoreCompiledModel.prepare` (model compiler), and `createArchetypeBody` copies the wooden body.
