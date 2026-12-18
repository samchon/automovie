# packages/archetypes/src/architecture/building/AutoMovieArchetypeEscalator.ts#AutoMovieArchetypeEscalator.tread

## @evidence ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeEscalator.ts#AutoMovieArchetypeEscalator.tread

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeEscalator.ts#AutoMovieArchetypeEscalator.tread #462b2f4 Opened the function, treadEscalatorArchetype, declareBoxes, readArchetypeOperation, the pitch, plate and rail offset constants and the archetype compile path. -->

`tread` is an archetype family for an escalator's moving step. It declares one tread box with a `tread` surface and the `leftRail` and `rightRail` handles, and states no motion: the motion compiler carries it along the step band. It returns `AutoMovieArchetype<TreadAffordance, TreadDimension>`.

It calls `packages/archetypes/src/internal/passenger-conveyance/treadEscalatorArchetype.ts#treadEscalatorArchetype`, which reads the given escalator's compiled `width` and `handrail`, states the step's mass and pitch, and calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes from the width where each stretch of handrail stands beside the step.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), asked for a tread with no free dimension.
- `packages/archetypes/src/internal/vehicle-structures/declareBoxes.ts#declareBoxes`, which rearranges the one row.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler); `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` unwraps the result.

The site frames, the mesh and the mass properties are computed by the model compiler.
