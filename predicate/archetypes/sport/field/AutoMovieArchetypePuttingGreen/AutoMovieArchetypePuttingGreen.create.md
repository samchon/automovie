# packages/archetypes/src/sport/field/AutoMovieArchetypePuttingGreen.ts#AutoMovieArchetypePuttingGreen.create

## @evidence ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypePuttingGreen.ts#AutoMovieArchetypePuttingGreen.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypePuttingGreen.ts#AutoMovieArchetypePuttingGreen.create #1fe3b37 Opened the function, createPuttingGreenArchetype, declarePuttingGreen, PUTTING_GREEN_CUP_DEPTH, PUTTING_GREEN_CUP_DIAMETER, PUTTING_GREEN_SECTORS, AutoMovieArchetypeBand, createArchetypeBand, AutoMovieArchetypeUnits and the archetype compile path. -->

A putting green is declared as an extruded square of turf with a round hole for the cup, a box closing the cup's bottom, the `green` surface, the `cup` socket and a nominal mass. No motion is stated, and the return type is `AutoMovieArchetype.IConstruction`.

`create` only calls `packages/archetypes/src/internal/field-and-court/createPuttingGreenArchetype.ts#createPuttingGreenArchetype`. Followed to the end:

- The provisional side range, built by `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`, is drawn by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler). No parameter can override it.
- `packages/archetypes/src/internal/field-and-court/declarePuttingGreen.ts#declarePuttingGreen` builds the declaration. Half the drawn side to either way, for the outline's corners, is a law read by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The cup's radius and depth and the base are the rules' constants and the family's own.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` passes it to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler); `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody` build the instance.

Triangulating the holed outline and the collision cells around the hole are the model compiler's work.
