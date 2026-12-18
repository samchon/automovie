# packages/archetypes/src/props/container/AutoMovieArchetypeVase.ts#AutoMovieArchetypeVase.create

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeVase.ts#AutoMovieArchetypeVase.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeVase.ts#AutoMovieArchetypeVase.create #13028e1 Opened the public file, createVaseArchetype, drawVessel, declareVesselWell and the archetype compile path. -->

`create` is an archetype of an upright glass vase. It declares a round floor, four walls, the `rim` and `inside` surfaces and a `body` grip at half height. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/container-geometry/createVaseArchetype.ts#createVaseArchetype`, which calls:

- `packages/archetypes/src/internal/container-geometry/drawVessel.ts#drawVessel`, which holds the vase bands as draw data.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/container-geometry/declareVesselWell.ts#declareVesselWell`, the floor, walls and surfaces.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes the grip's half height and the well's sizes.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The meshes, part places and mass properties are computed by the model compiler.
