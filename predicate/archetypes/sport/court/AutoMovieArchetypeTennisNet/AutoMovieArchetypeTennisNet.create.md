# packages/archetypes/src/sport/court/AutoMovieArchetypeTennisNet.ts#AutoMovieArchetypeTennisNet.create

## @evidence ../../../../../packages/archetypes/src/sport/court/AutoMovieArchetypeTennisNet.ts#AutoMovieArchetypeTennisNet.create

A tennis net is declared as two square posts, a sagging cord, two collision panels, the knotted netting, the white tape and centre strap, the post grips, the net's top ledge and a mass. The family declares no motion of the net. It returns `AutoMovieArchetype.IConstruction`.

`create` only calls `packages/archetypes/src/internal/field-and-court/createTennisNetArchetype.ts#createTennisNetArchetype`. Followed to the end:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) draws width, centre height, post height, post offset, post section and mass from `GOAL_BANDS.tennisNet` in `GOAL_BUILD_UNITS`, ITF figures, on the request `packages/archetypes/src/internal/field-and-court/drawGoal.ts#drawGoal` states from every goal kind's bands.
- `packages/archetypes/src/internal/field-and-court/declareTennisNet.ts#declareTennisNet` builds the declaration. The posts' half spacing, their height above the cord, and the netting and tape heights at the posts and the middle are laws read by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The tape's drop, hem and binding are arithmetic on the rules' constant sizes only, and the tape is declared as a sweep the compiler meshes.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` sends it to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler); `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody` build the instance.

The netting's knot grid, the swept tape, the panels' placement and the inertia are computed by the model compiler.
