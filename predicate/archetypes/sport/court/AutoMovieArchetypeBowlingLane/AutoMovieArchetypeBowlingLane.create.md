# packages/archetypes/src/sport/court/AutoMovieArchetypeBowlingLane.ts#AutoMovieArchetypeBowlingLane.create

## @evidence ../../../../../packages/archetypes/src/sport/court/AutoMovieArchetypeBowlingLane.ts#AutoMovieArchetypeBowlingLane.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/court/AutoMovieArchetypeBowlingLane.ts#AutoMovieArchetypeBowlingLane.create #d8ce2f8 Opened the function, createBowlingLaneArchetype, declareBowlingLane, the width band and the archetype compile path. -->

The ten-pin lane's archetype family. `create` states the approach, foul line, lane, gutters, ten pin footings, their sites and an assembly mass, and returns `AutoMovieArchetype.IConstruction`. Nothing on the lane moves.

It calls `packages/archetypes/src/internal/sport-implements/createBowlingLaneArchetype.ts#createBowlingLaneArchetype`. The lane width is the only free dimension: the producer states its band with `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres` (which records it through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`) and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) draws it.

`packages/archetypes/src/internal/sport-implements/declareBowlingLane.ts#declareBowlingLane` declares the parts. The one figure that follows the drawn width, the lane together with both gutters, comes from `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The other lengths are fixed specification figures converted from inches. Pins are not placed by coordinates: each footing turns and reaches one spacing from the one before it.

`packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` passes the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler), which resolves the anchor chain; the archetype reads it with `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
