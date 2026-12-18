# packages/archetypes/src/furniture/AutoMovieArchetypeTable.ts#AutoMovieArchetypeTable.create

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeTable.ts#AutoMovieArchetypeTable.create

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeTable.ts#AutoMovieArchetypeTable.create #2e4180b Opened the function, createTableArchetype with drawTable, declareTable and declareSupport, TABLE_BANDS, TABLE_SIZES, TABLE_UNITS, the leg, pedestal, overhang and pupil-top constants and the archetype compile path. -->

`create` is an archetype family of nine table and counter kinds. It declares the top, its legs, pedestals or set back base, their connections, the `top` surface, the `stack` site and four edge ledges, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/table-geometry/createTableArchetype.ts#createTableArchetype`, which calls:

- `packages/archetypes/src/internal/table-geometry/createTableArchetype.ts#drawTable`, which holds the draw data: each kind's bands and catalogue sizes.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/table-geometry/createTableArchetype.ts#declareTable`, which builds the declaration. The height under the top is computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/internal/table-geometry/createTableArchetype.ts#declareSupport`, which declares what stands under the top; its leg ends, pedestal sizes and base depth are computed by the same `derive`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The sizes and knee space are read or recorded, and the leg and overhang figures are constants. The meshes, part places and mass properties are computed by the model compiler.
