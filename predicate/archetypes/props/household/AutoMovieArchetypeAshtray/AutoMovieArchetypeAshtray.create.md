# packages/archetypes/src/props/household/AutoMovieArchetypeAshtray.ts#AutoMovieArchetypeAshtray.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeAshtray.ts#AutoMovieArchetypeAshtray.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeAshtray.ts#AutoMovieArchetypeAshtray.create #21c887a Opened the public file, createDishArchetype, drawVessel with dish, declareVesselWell and the archetype compile path. -->

`create` is an archetype of a glass ashtray. It declares a round floor, four walls, the `rim` and `inside` surfaces and a precision `body` pinch under the floor. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/container-geometry/createDishArchetype.ts#createDishArchetype` with `ashtray`, which calls:

- `packages/archetypes/src/internal/container-geometry/drawVessel.ts#drawVessel`, which holds the draw data; its `dish` option lists the two recorded ashtrays.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which takes the chosen ashtray's figures.
- `packages/archetypes/src/internal/container-geometry/declareVesselWell.ts#declareVesselWell`, whose runtime sizes go through `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The sizes and masses are recorded catalogue figures. The meshes, part places and mass properties are computed by the model compiler.
