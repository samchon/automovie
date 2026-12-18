# packages/archetypes/src/furniture/AutoMovieArchetypeConsole.ts#AutoMovieArchetypeConsole.create

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeConsole.ts#AutoMovieArchetypeConsole.create

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeConsole.ts#AutoMovieArchetypeConsole.create #61b6b20 Opened the function, createConsoleArchetype with declareConsole, CONSOLE_BANDS, CONSOLE_SIZES, CONSOLE_UNITS and the archetype compile path. -->

`create` is an archetype family for a control console. It declares the work surface, two end panels, the equipment body, their connections, the `surface` and `edge` sites, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/table-geometry/createConsoleArchetype.ts#createConsoleArchetype`, which states the draw data with the catalogue widths and calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/table-geometry/createConsoleArchetype.ts#declareConsole`, which builds the declaration. An end panel's height is computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The depths and surface thickness are read from the maker's sheet and the panel thickness is an authored estimate. The box meshes, stacked places and mass properties are computed by the model compiler.
