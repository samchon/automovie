# packages/archetypes/src/props/household/AutoMovieArchetypeServingTray.ts#AutoMovieArchetypeServingTray.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeServingTray.ts#AutoMovieArchetypeServingTray.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeServingTray.ts#AutoMovieArchetypeServingTray.create #6b20b99 Opened the public file, createServingTrayArchetype, drawTray, declareTrayWell and the archetype compile path. -->

`create` is an archetype of a serving tray. It declares the floor, walls, the `inside` surface, two end hooks, the `palm` hold, the `rest` socket, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/tableware-geometry/createServingTrayArchetype.ts#createServingTrayArchetype`, which calls:

- `packages/archetypes/src/internal/tableware-geometry/drawTray.ts#drawTray`, which holds the draw data: the recorded trays.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and takes the model's sizes.
- `packages/archetypes/src/internal/tableware-geometry/declareTrayWell.ts#declareTrayWell`, the floor, walls and inside.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes the wall sizes and the hooks' half depth length.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The wall thickness is an estimate constant. The meshes, part places and mass properties are computed by the model compiler.
