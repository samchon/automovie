# packages/archetypes/src/furniture/AutoMovieArchetypeMattress.ts#AutoMovieArchetypeMattress.create

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeMattress.ts#AutoMovieArchetypeMattress.create

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeMattress.ts#AutoMovieArchetypeMattress.create #ae85f5a Opened the function, createMattressArchetype, drawBed, declareBedSites, BED_BANDS, MATTRESS_SIZES, BED_UNITS and the archetype compile path. -->

`create` is an archetype family for a loose mattress. It declares one box, its ground connection, the `surface` and the two long-edge seats, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/bed-geometry/createMattressArchetype.ts#createMattressArchetype`, which calls:

- `packages/archetypes/src/internal/bed-geometry/drawBed.ts#drawBed`, which holds the draw data: the `mattress` bands and catalogue sizes.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/bed-geometry/declareBedSites.ts#declareBedSites`, which declares the sites; the seats' depth is computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The footprint and thickness are read. The box mesh, site places and mass properties are computed by the model compiler.
