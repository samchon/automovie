# packages/archetypes/src/props/tool/AutoMovieArchetypeSpinningRod.ts#AutoMovieArchetypeSpinningRod.create

## @evidence ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeSpinningRod.ts#AutoMovieArchetypeSpinningRod.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/tool/AutoMovieArchetypeSpinningRod.ts#AutoMovieArchetypeSpinningRod.create #a93f5c8 Opened create, createSpinningRodArchetype, the spinning rod band, unit and grip tables and the archetype compile path. -->

`create` declares a spinning rod on its butt: the rod, its reel, the reel's arm and knob on a `crank` joint, the `grip`, `tip` and `handle` contacts and a mass. It returns `IConstruction` and states no motion.

It only calls `packages/archetypes/src/internal/handheld-accessories/createSpinningRodArchetype.ts#createSpinningRodArchetype`. That producer asks `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) for length, crank, retrieve and mass from the sourced bands, and hands its declaration to `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which ends in `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler).

The drawn length goes straight into the rod's end. The arm's end and the knob hang the drawn crank below the reel's axis, a length that `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) signs downward. `retrieve` shapes no part and is only recorded in `dimensions`. Every other figure is a constant of the family, and the sum and halving of the constant grip are arithmetic on constants alone.

Part placement, the joint's travel, site frames and mass properties are the model compiler's.
