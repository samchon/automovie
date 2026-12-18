# packages/archetypes/src/architecture/building/AutoMovieArchetypeWindow.ts#AutoMovieArchetypeWindow.create

## @evidence ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeWindow.ts#AutoMovieArchetypeWindow.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeWindow.ts#AutoMovieArchetypeWindow.create #9894f07 Opened the function, createWindowArchetype, declareWindow, WINDOW_BANDS, WINDOW_SHARED, WINDOW_HANDLE, WINDOW_UNITS, WINDOW_SASH and the archetype compile path. -->

`create` is an archetype family. It declares a window: a wall up to the sill, jambs and head, a sash of four rails round a pane with its handle, the `sash` hinge or slider, the `handle`, `sill` and `aperture` sites, a breakable pane, its mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/building-openings/createWindowArchetype.ts#createWindowArchetype`, which computes no value, states the choice of sash kind over `WINDOW_BANDS` and calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the dimensions.
- `packages/archetypes/src/internal/building-openings/declareWindow.ts#declareWindow`, which builds the declaration. Every size and place that follows from the drawn opening, the wall's and jambs' extents, the pane and rails and the handle's ends on the stile, is computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The sash's construction figures are authored constants. The part places, joint frames and mass properties are computed by the model compiler.
