# packages/archetypes/src/furniture/AutoMovieArchetypeHospitalBed.ts#AutoMovieArchetypeHospitalBed.create

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeHospitalBed.ts#AutoMovieArchetypeHospitalBed.create

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeHospitalBed.ts#AutoMovieArchetypeHospitalBed.create #7db0a67 Opened the function, createHospitalBedArchetype with declareHospitalBed, drawBed, declareBedSites, BED_BANDS, BED_CORNERS, BED_UNITS and the archetype compile path. -->

`create` is an archetype family for a hospital bed. It declares four casters, the base, the mattress and two siderails, their connections, the mattress's sites and the two rail bars, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/bed-geometry/createHospitalBedArchetype.ts#createHospitalBedArchetype`, which calls:

- `packages/archetypes/src/internal/bed-geometry/drawBed.ts#drawBed`, which holds the draw data for the `hospital` kind.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/bed-geometry/createHospitalBedArchetype.ts#declareHospitalBed`, which builds the declaration. The base's height over the casters, a siderail's width and height and each caster's place across are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). It calls `packages/archetypes/src/internal/bed-geometry/declareBedSites.ts#declareBedSites`, whose seat depth is computed by the same `derive`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The surface, frame and caster figures are read from the maker's sheet and the casters' spread is an authored estimate. The meshes, part places and mass properties are computed by the model compiler.
