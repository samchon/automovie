# packages/archetypes/src/furniture/AutoMovieArchetypeBunkBed.ts#AutoMovieArchetypeBunkBed.create

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeBunkBed.ts#AutoMovieArchetypeBunkBed.create

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeBunkBed.ts#AutoMovieArchetypeBunkBed.create #39b8d24 Opened the function, createBunkBedArchetype with declareBunkBed, drawBed, declareBedSites, BED_BANDS, BED_CORNERS, BED_UNITS and the archetype compile path. -->

`create` is an archetype family for a bunk bed. It declares four posts, two supports with their mattresses, the two upper guardrails, the `guard` bar, the `upper` surface, the lower mattress's sites, mass, material and resting surface. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/bed-geometry/createBunkBedArchetype.ts#createBunkBedArchetype`, which calls:

- `packages/archetypes/src/internal/bed-geometry/drawBed.ts#drawBed`, which holds the draw data for the `bunk` kind.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/bed-geometry/createBunkBedArchetype.ts#declareBunkBed`, which builds the declaration. The guardrail's height, the guard bar's length and the posts' places are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). It calls `packages/archetypes/src/internal/bed-geometry/declareBedSites.ts#declareBedSites`, whose seat depth is computed by the same `derive`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The frame sizes are read and the guard limits are 16 CFR 1513's. The meshes, part places and mass properties are computed by the model compiler.
