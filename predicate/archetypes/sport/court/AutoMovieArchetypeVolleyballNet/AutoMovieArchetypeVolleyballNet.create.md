# packages/archetypes/src/sport/court/AutoMovieArchetypeVolleyballNet.ts#AutoMovieArchetypeVolleyballNet.create

## @evidence ../../../../../packages/archetypes/src/sport/court/AutoMovieArchetypeVolleyballNet.ts#AutoMovieArchetypeVolleyballNet.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/court/AutoMovieArchetypeVolleyballNet.ts#AutoMovieArchetypeVolleyballNet.create #bbfb7a6 Opened the function, createVolleyballNetArchetype, drawGoal, declareVolleyballNet, GOAL_BANDS, GOAL_BUILD_UNITS, GOAL_BUILD_NETS, GOAL_BUILD_NAMES, VOLLEYBALL_NET_ESTIMATES, VOLLEYBALL_NET_SIDE, VOLLEYBALL_NET_ANTENNA_ABOVE, AutoMovieArchetypeBand, createArchetypeBand and the archetype compile path. -->

A volleyball net is declared as the net panel hung at its class's height, an antenna over each side line, two posts, the top ledge, post grips and a mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

`create` only calls `packages/archetypes/src/internal/field-and-court/createVolleyballNetArchetype.ts#createVolleyballNetArchetype`. Followed to the end:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) resolves the men's or women's class, whose top height `GOAL_BUILD_NETS` states, and draws the rest from `GOAL_BANDS.volleyballNet` in `GOAL_BUILD_UNITS`. `create` only sets the id and competition apart from the dimensions, and `packages/archetypes/src/internal/field-and-court/drawGoal.ts#drawGoal` states the request with every goal kind's bands and the competitions' figures as data.
- `packages/archetypes/src/internal/field-and-court/declareVolleyballNet.ts#declareVolleyballNet` builds the declaration. The posts' distance from the middle, the constant half court width plus the drawn offset, is a law read by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The side lines, antenna reach and strut radii are constants.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler), then `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody` build the returned object.

The strut meshes, the net's hanging at its top and the mass properties are model compiler work.
