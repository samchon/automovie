# packages/archetypes/src/props/container/AutoMovieArchetypeBowl.ts#AutoMovieArchetypeBowl.create

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeBowl.ts#AutoMovieArchetypeBowl.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeBowl.ts#AutoMovieArchetypeBowl.create #fa355e9 Opened the public file, createDishArchetype, drawVessel with dish, declareVesselWell and the archetype compile path. -->

`create` is an archetype of a ceramic bowl. It declares a round floor, four walls, the `rim` and `inside` surfaces and a two-hand `body` grip under the floor. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/container-geometry/createDishArchetype.ts#createDishArchetype` with `bowl`, which calls:

- `packages/archetypes/src/internal/container-geometry/drawVessel.ts#drawVessel`, which holds the draw data; its `dish` option lists the recorded bowls as whole models.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the model and takes its figures.
- `packages/archetypes/src/internal/container-geometry/declareVesselWell.ts#declareVesselWell`, whose floor radius and wall sizes are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The wall thickness is an estimate constant. The meshes, part places and mass properties are computed by the model compiler.
