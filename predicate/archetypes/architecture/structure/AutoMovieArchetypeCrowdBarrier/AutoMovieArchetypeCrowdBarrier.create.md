# packages/archetypes/src/architecture/structure/AutoMovieArchetypeCrowdBarrier.ts#AutoMovieArchetypeCrowdBarrier.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeCrowdBarrier.ts#AutoMovieArchetypeCrowdBarrier.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeCrowdBarrier.ts#AutoMovieArchetypeCrowdBarrier.create #0fe13a4 Opened the function, createCrowdBarrierArchetype, declareCrowdBarrier, its estimates, the crowdBarrier bands and the archetype compile path. -->

`create` is an archetype family for a steel crowd barrier. It declares two feet, two posts, a top and a bottom rail as struts, a picket repeated along the bottom rail, a `rail` grip, the mass and the material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

The function calls `packages/archetypes/src/internal/street-fixtures/createCrowdBarrierArchetype.ts#createCrowdBarrierArchetype`, which calls:

1. `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) with `OBSTACLE_BANDS.crowdBarrier`, data recorded by `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres` and `packages/archetypes/src/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.of` through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`.
2. `packages/archetypes/src/internal/street-fixtures/declareCrowdBarrier.ts#declareCrowdBarrier`, which builds the declaration with the estimated sizes of `CROWD_BARRIER_ESTIMATES`.
3. `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which calls `AutoMovieCoreModelCompiler.compile` and `packages/core/src/model/AutoMovieCoreCompiledModel.ts#AutoMovieCoreCompiledModel.prepare` (model compiler), then `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`, which read and copy the result.

In core, `draw` is `packages/core/src/internal/model-compiler/drawModel.ts#drawModel`, `compile` is `packages/core/src/internal/model-compiler/compileModelDeclaration.ts#compileModelDeclaration`, `prepare` with its rest `pose` is `packages/core/src/internal/model-compiler/pose/prepareCompiledModel.ts#prepareCompiledModel`, and `derive` is `packages/core/src/internal/model-compiler/deriveModelDimension.ts#deriveModelDimension`, reading through `packages/core/src/internal/model-compiler/collectModelLawDimensions.ts#collectModelLawDimensions` and `packages/core/src/internal/model-compiler/evaluateModelLaw.ts#evaluateModelLaw`. The band figures are estimates from search results only, as `OBSTACLE_CROWD` says.

The declaration's local `sum` only names laws: the tube's radius, the run between the posts, the posts' places and heights, the bottom rail's offset and the picket's length all follow from drawn dimensions, and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` computes each. The picket's radius is half a fixed estimate. The model compiler counts and places the pickets from the stated least spacing, and computes strut frames, meshes, site frames and mass properties.
