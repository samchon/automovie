# packages/archetypes/src/props/tool/AutoMovieArchetypeTool.ts#AutoMovieArchetypeTool.create

## @evidence ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeTool.ts#AutoMovieArchetypeTool.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeTool.ts#AutoMovieArchetypeTool.create #397f8e5 Opened create, createToolArchetype, the eight kind creators, drawHandTool, declareToolHandle, declareStagePrimingWire and the archetype compile path. -->

`create` reads a saved hand-tool recipe and builds the tool of its `kind`: a hammer, hand saw, screwdriver, spoon, fork, ladle, table knife or priming wire. It returns `IConstruction` and states no motion.

It only calls `packages/archetypes/src/internal/hand-tool-geometry/createToolArchetype.ts#createToolArchetype`, which refuses an unknown kind through `packages/archetypes/src/internal/seeded-parameters/refuseArchetypeVariant.ts#refuseArchetypeVariant` and otherwise calls that kind's creator: `createHammerArchetype`, `createHandSawArchetype`, `createScrewdriverArchetype`, `createSpoonArchetype`, `createForkArchetype`, `createLadleArchetype`, `createTableKnifeArchetype` or `createStagePrimingWireArchetype`, all in `packages/archetypes/src/internal/hand-tool-geometry/`. Followed to the end:

- Each asks `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) for the dimensions, on the request `packages/archetypes/src/internal/hand-tool-geometry/drawHandTool.ts#drawHandTool` states: every kind's bands and model figures as data, so a dimension only another kind has is refused.
- Each states its parts, sites and physics. `packages/archetypes/src/internal/hand-tool-geometry/declareToolHandle.ts#declareToolHandle` states the shared handle and its grip, and `packages/archetypes/src/internal/hand-tool-geometry/declareStagePrimingWire.ts#declareStagePrimingWire` the priming wire.
- Every length, height and place that follows from a drawn dimension is a law read by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), including the held run the handle caps. A radius from a drawn diameter is such a law too, and the other figures are the family's constants or arithmetic on them.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler).

Mesh, placements, site frames and mass properties are the model compiler's.
