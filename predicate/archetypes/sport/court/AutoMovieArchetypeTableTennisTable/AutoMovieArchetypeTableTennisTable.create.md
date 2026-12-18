# packages/archetypes/src/sport/court/AutoMovieArchetypeTableTennisTable.ts#AutoMovieArchetypeTableTennisTable.create

## @evidence ../../../../../packages/archetypes/src/sport/court/AutoMovieArchetypeTableTennisTable.ts#AutoMovieArchetypeTableTennisTable.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/court/AutoMovieArchetypeTableTennisTable.ts#AutoMovieArchetypeTableTennisTable.create #dedb1d5 Opened create, createTableTennisTableArchetype and declareTableTennisTable. -->

A fixed table: a top, a net, four legs, the playing surface, the net's top and the two end lines, with a nominal mass. It returns the compiled model and has no free dimension.

`create` forwards to `packages/archetypes/src/internal/racquet-geometry/createTableTennisTableArchetype.ts#createTableTennisTableArchetype`, which opens an empty draw with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw`, declares with `packages/archetypes/src/internal/racquet-geometry/declareTableTennisTable.ts#declareTableTennisTable` and compiles with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

Every size in the declaration is a constant of the ITTF Laws or an estimate written beside it, and the sums among them involve constants only. No value changes with a draw, a scene or a neighbour. The legs are hung under the top by named faces that the compiler resolves.
