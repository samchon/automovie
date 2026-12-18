# packages/archetypes/src/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.create

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.create

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.create #c447159 Opened the function, createBedArchetype, createMattressArchetype, createHospitalBedArchetype, createGurneyArchetype, createCribArchetype, createBunkBedArchetype, createPlatformBedArchetype, drawBed, declareBedSites and the archetype compile path. -->

`create` is an archetype family that replays a saved bed variant. It declares nothing of its own: the declaration is the one of the factory the `kind` names. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/bed-geometry/createBedArchetype.ts#createBedArchetype`, which calls one of:

- `packages/archetypes/src/internal/bed-geometry/createMattressArchetype.ts#createMattressArchetype` for a loose mattress.
- `packages/archetypes/src/internal/bed-geometry/createHospitalBedArchetype.ts#createHospitalBedArchetype` for a hospital bed, built by its `declareHospitalBed`.
- `packages/archetypes/src/internal/bed-geometry/createGurneyArchetype.ts#createGurneyArchetype` for a stretcher.
- `packages/archetypes/src/internal/bed-geometry/createCribArchetype.ts#createCribArchetype` for a crib, built by its `declareCrib`, `declareBar`, `declareSlat` and `declareSlatRow`.
- `packages/archetypes/src/internal/bed-geometry/createBunkBedArchetype.ts#createBunkBedArchetype` for a bunk bed, built by its `declareBunkBed`.
- `packages/archetypes/src/internal/bed-geometry/createPlatformBedArchetype.ts#createPlatformBedArchetype` for a single or double platform bed.

Each takes its draw data from `packages/archetypes/src/internal/bed-geometry/drawBed.ts#drawBed`, draws with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw`, computes its sizes and places with `AutoMovieCoreModelCompiler.derive` and hands the declaration through `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` to `AutoMovieCoreModelCompiler.compile` (all model compiler); all but the crib declare sites with `packages/archetypes/src/internal/bed-geometry/declareBedSites.ts#declareBedSites`. The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
