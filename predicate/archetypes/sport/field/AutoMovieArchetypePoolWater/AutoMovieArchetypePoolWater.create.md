# packages/archetypes/src/sport/field/AutoMovieArchetypePoolWater.ts#AutoMovieArchetypePoolWater.create

## @evidence ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypePoolWater.ts#AutoMovieArchetypePoolWater.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypePoolWater.ts#AutoMovieArchetypePoolWater.create #aa616a0 Opened the function, createPoolWaterArchetype, declarePoolWater, POOL_WATER_BANDS, POOL_WATER_UNITS, AutoMovieArchetypeBand, createArchetypeBand and the archetype compile path. -->

The pool water surface is declared as one translucent sheet with a `water` affordance and no physics. It is a visual model: no waves, flow or buoyancy are stated here. The function returns an `AutoMovieArchetype.IAdmission` with null physical properties.

`create` only calls `packages/archetypes/src/internal/field-and-court/createPoolWaterArchetype.ts#createPoolWaterArchetype`. Followed to the end:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) draws width and length from `POOL_WATER_BANDS` in `POOL_WATER_UNITS`, ranges built through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`.
- `packages/archetypes/src/internal/field-and-court/declarePoolWater.ts#declarePoolWater` builds the declaration. The sheet's outline reaches half of each drawn span, and both halves are laws read by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` sends it to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler), and the returned object is prepared by `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

Meshing the sheet and turning it level is done by the model compiler.
