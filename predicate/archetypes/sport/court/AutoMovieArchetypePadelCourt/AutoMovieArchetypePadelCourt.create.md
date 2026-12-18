# packages/archetypes/src/sport/court/AutoMovieArchetypePadelCourt.ts#AutoMovieArchetypePadelCourt.create

## @evidence ../../../../../packages/archetypes/src/sport/court/AutoMovieArchetypePadelCourt.ts#AutoMovieArchetypePadelCourt.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/court/AutoMovieArchetypePadelCourt.ts#AutoMovieArchetypePadelCourt.create #f0b6e45 Opened the function, createPadelCourtArchetype, declarePadelCourt and the archetype compile path. -->

A padel court is one fixed archetype family without free dimensions: net, two back walls, four pairs of side panels, three sockets and a nominal mass. `create` returns `AutoMovieArchetype.IConstruction` and states no motion.

The call chain is `packages/archetypes/src/internal/sport-implements/createPadelCourtArchetype.ts#createPadelCourtArchetype`, then:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) over an empty set of dimensions.
- `packages/archetypes/src/internal/sport-implements/declarePadelCourt.ts#declarePadelCourt`, a declaration built from the federation's constants. Its halves of the length and width and the panel offsets are sums of those constants alone, which no body, scene or neighbour changes; walls meet the floor and the court's edge by face alignment.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, ending in `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler) and in the constructor's `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

Panel placements, site frames and inertia are the model compiler's.
