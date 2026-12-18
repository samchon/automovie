# packages/archetypes/src/props/tool/AutoMovieArchetypeScissors.ts#AutoMovieArchetypeScissors.create

## @evidence ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeScissors.ts#AutoMovieArchetypeScissors.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeScissors.ts#AutoMovieArchetypeScissors.create #5784196 Opened create, createScissorsArchetype, SCISSORS_SIZE and the archetype compile path. -->

`create` declares closed scissors lying flat: two blades and two rings, a `pivot` hinge, the two ring handles, the `cut` and `tip` sockets and a mass. It returns `IConstruction` and states no motion.

It only calls `packages/archetypes/src/internal/handheld-accessories/createScissorsArchetype.ts#createScissorsArchetype`. That producer asks `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) for a frame with no free dimension, states the parts from `packages/archetypes/src/internal/handheld-accessories/SCISSORS_SIZE.ts#SCISSORS_SIZE`, and compiles through `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler).

An author can change only the id, so the rings' setback behind the pivot and the cut's place midway along the blade are arithmetic on the table's constants. Meshes, placements, the hinge's motion and mass properties are the model compiler's.
