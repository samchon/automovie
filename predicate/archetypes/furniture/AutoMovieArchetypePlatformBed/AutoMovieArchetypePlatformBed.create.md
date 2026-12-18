# packages/archetypes/src/furniture/AutoMovieArchetypePlatformBed.ts#AutoMovieArchetypePlatformBed.create

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypePlatformBed.ts#AutoMovieArchetypePlatformBed.create

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypePlatformBed.ts#AutoMovieArchetypePlatformBed.create #fe22b80 Opened the function, createPlatformBedArchetype, drawBed, declareBedSites, BED_BANDS, BED_UNITS and the archetype compile path. -->

`create` is an archetype family for a single or double platform bed. It declares a base, a mattress and a headboard, their connections, the mattress's sites, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/bed-geometry/createPlatformBedArchetype.ts#createPlatformBedArchetype`, which calls:

- `packages/archetypes/src/internal/bed-geometry/drawBed.ts#drawBed`, which holds the draw data for the named size.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes the base's and headboard's heights.
- `packages/archetypes/src/internal/bed-geometry/declareBedSites.ts#declareBedSites`, which declares the sites with the seat depth computed by `derive`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The headboard's rise above the bed and its thickness are authored constants. The box meshes, stacked places and mass properties are computed by the model compiler.
