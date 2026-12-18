# packages/archetypes/src/animals/wildlife/AutoMovieArchetypeSnake.ts#AutoMovieArchetypeSnake.create

## @evidence ../../../../../packages/archetypes/src/animals/wildlife/AutoMovieArchetypeSnake.ts#AutoMovieArchetypeSnake.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/wildlife/AutoMovieArchetypeSnake.ts#AutoMovieArchetypeSnake.create #ddb90ed Opened create, createSnake, declareSnake, SNAKE_BANDS, SNAKE_UNITS and SNAKE_SEGMENTS. -->

The snake family's entry, returning a construction of the hinged chain.

It calls `packages/archetypes/src/internal/snake-geometry/createSnake.ts#createSnake`, which in order uses `@automovie/core#AutoMovieCoreModelCompiler.draw` for the length (band `snake-geometry/SNAKE_BANDS.ts`, units `SNAKE_UNITS`), `snake-geometry/declareSnake.ts#declareSnake`, and `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

`declareSnake` returns `IAutoMovieModelDeclaration`. It lists a head ball, `SNAKE_SEGMENTS` struts between stated stations of the body line, a ball of no density over each joint, and a hinge per joint. Station spacing and link radii are the snake's own outline: length divided evenly, and each link the mean of its two end radii. The physics entry states only the tissue density, so volume, mass, centre and inertia come from the model compiler, as do the meshes and joint frames.
