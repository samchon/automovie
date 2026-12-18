# packages/archetypes/src/furniture/AutoMovieArchetypeGurney.ts#AutoMovieArchetypeGurney.create

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeGurney.ts#AutoMovieArchetypeGurney.create

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeGurney.ts#AutoMovieArchetypeGurney.create #8b2a330 Opened the function, createGurneyArchetype, drawBed, declareBedSites, BED_BANDS, BED_CORNERS, BED_UNITS and the archetype compile path. -->

`create` is an archetype family for a caster stretcher. It declares four casters, the base, the mattress, their connections, the mattress's sites, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/bed-geometry/createGurneyArchetype.ts#createGurneyArchetype`, which calls:

- `packages/archetypes/src/internal/bed-geometry/drawBed.ts#drawBed`, which holds the draw data for the `gurney` kind.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes the base's height over the casters and each caster's place across.
- `packages/archetypes/src/internal/bed-geometry/declareBedSites.ts#declareBedSites`, which declares the sites with the seat depth computed by `derive`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The surface, frame and caster figures are read from the maker's specification sheet. The meshes, part places and mass properties are computed by the model compiler.
