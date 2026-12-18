# packages/archetypes/src/props/household/AutoMovieArchetypeTray.ts#AutoMovieArchetypeTray.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeTray.ts#AutoMovieArchetypeTray.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeTray.ts#AutoMovieArchetypeTray.create #cfdd6cc Opened the public file, createTrayArchetype, createCarryBasketArchetype, createServingTrayArchetype, drawTray, declareTrayWell and the archetype compile path. -->

`create` replays a saved serving tray or carry basket. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/tableware-geometry/createTrayArchetype.ts#createTrayArchetype`, which selects one of:

- `packages/archetypes/src/internal/tableware-geometry/createCarryBasketArchetype.ts#createCarryBasketArchetype`, the deep basket with its bar.
- `packages/archetypes/src/internal/tableware-geometry/createServingTrayArchetype.ts#createServingTrayArchetype`, the low tray with end hooks.

Both call `packages/archetypes/src/internal/tableware-geometry/drawTray.ts#drawTray` for the draw data, `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) and `packages/archetypes/src/internal/tableware-geometry/declareTrayWell.ts#declareTrayWell`, and compute their runtime sizes with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). Each ends in `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The meshes, part places and mass properties are computed by the model compiler.
