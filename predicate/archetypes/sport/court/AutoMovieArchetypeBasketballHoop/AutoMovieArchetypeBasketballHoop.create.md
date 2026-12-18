# packages/archetypes/src/sport/court/AutoMovieArchetypeBasketballHoop.ts#AutoMovieArchetypeBasketballHoop.create

## @evidence ../../../../../packages/archetypes/src/sport/court/AutoMovieArchetypeBasketballHoop.ts#AutoMovieArchetypeBasketballHoop.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/court/AutoMovieArchetypeBasketballHoop.ts#AutoMovieArchetypeBasketballHoop.create #22f099f Opened the function, createBasketballHoopArchetype, drawGoal, declareBasketballHoop, GOAL_BANDS, GOAL_BUILD_UNITS, GOAL_BUILD_NAMES, BASKETBALL_HOOP_ARC_RODS, BASKETBALL_HOOP_BOARD_BELOW_RING, BASKETBALL_HOOP_RING_RODS, AutoMovieArchetypeBand, createArchetypeBand and the archetype compile path. -->

A basketball hoop is declared as a backboard box, a bracket strut and a ring of sixteen rods, with hook grips on three rods, the board face, the rim opening and a mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

`create` only calls `packages/archetypes/src/internal/field-and-court/createBasketballHoopArchetype.ts#createBasketballHoopArchetype`. Followed to the end:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) draws the dimensions from the request `packages/archetypes/src/internal/field-and-court/drawGoal.ts#drawGoal` states, which lists every goal kind's bands as data and selects `GOAL_BANDS.basketballHoop` in `GOAL_BUILD_UNITS`, FIBA figures recorded through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`.
- `packages/archetypes/src/internal/field-and-court/declareBasketballHoop.ts#declareBasketballHoop` builds the declaration. The bracket's height, the ring's centre-line radius, the ring centre's distance from the board and the board's foot are each a law read by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The rod radius and rim opening are such laws too, and the rod pitch and grip turns are constants.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` passes the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler); the returned object comes from `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The torus mesh, the rods' frames at their turns and the mass properties are the model compiler's.
