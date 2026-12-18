# packages/archetypes/src/props/container/AutoMovieArchetypeVessel.ts#AutoMovieArchetypeVessel.create

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeVessel.ts#AutoMovieArchetypeVessel.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeVessel.ts#AutoMovieArchetypeVessel.create #3394ddb Opened the public file, createVesselArchetype, createCookingPotArchetype, createVaseArchetype, createDishArchetype, drawVessel, declareVesselWell and the archetype compile path. -->

`create` replays a saved vessel: a bowl, ashtray, saucepan, stockpot or vase. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/container-geometry/createVesselArchetype.ts#createVesselArchetype`, which selects by kind one of:

- `packages/archetypes/src/internal/container-geometry/createCookingPotArchetype.ts#createCookingPotArchetype`, the saucepan and stockpot with handles.
- `packages/archetypes/src/internal/container-geometry/createVaseArchetype.ts#createVaseArchetype`, the vase with its half height grip.
- `packages/archetypes/src/internal/container-geometry/createDishArchetype.ts#createDishArchetype`, the bowl and ashtray with an underside grip.

Each of them calls `packages/archetypes/src/internal/container-geometry/drawVessel.ts#drawVessel` for the draw data, `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) to admit and draw, and `packages/archetypes/src/internal/container-geometry/declareVesselWell.ts#declareVesselWell` for the floor and walls. Sizes that follow from the diameter and height are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). Each ends in `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The meshes, part places and mass properties are computed by the model compiler.
