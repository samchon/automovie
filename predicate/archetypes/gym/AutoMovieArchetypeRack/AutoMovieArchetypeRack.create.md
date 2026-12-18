# packages/archetypes/src/gym/AutoMovieArchetypeRack.ts#AutoMovieArchetypeRack.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeRack.ts#AutoMovieArchetypeRack.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeRack.ts#AutoMovieArchetypeRack.create #06fe6a2 Opened create, createRack, declareRack, the rack constants and the archetype compile path. -->

`create` declares a squat rack: two uprights, two bar hooks, their connections, the `rest` ledge and a steel mass. It is a family function, holds no motion and returns `IConstruction`.

Its one call is `packages/archetypes/src/internal/load-models/createRack.ts#createRack`. That has `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) choose height, width, rest height and mass, calls `packages/archetypes/src/internal/load-models/declareRack.ts#declareRack` for the declaration and gives it to `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which runs the model compiler.

The seat below the resting bar and the ledge's middle between post and hook are stated as `offset` plus `reach` on their anchors, so the compiler does that placing. The uprights stand at half the drawn width either side, each place a law `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` writes for `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The compiler also seats the boxes through the declared connections and computes mass properties and the ledge frame.
