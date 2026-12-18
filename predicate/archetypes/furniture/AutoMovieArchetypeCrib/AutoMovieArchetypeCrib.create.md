# packages/archetypes/src/furniture/AutoMovieArchetypeCrib.ts#AutoMovieArchetypeCrib.create

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeCrib.ts#AutoMovieArchetypeCrib.create

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeCrib.ts#AutoMovieArchetypeCrib.create #ceae509 Opened the function, createCribArchetype with declareCrib, declareBar, declareSlat and declareSlatRow, drawBed, BED_BANDS, BED_CORNERS, BED_UNITS and the archetype compile path. -->

`create` is an archetype family for a full-size crib. It declares the support panel, the mattress, four posts, the top rails, lower rails and slats, the rows that repeat the slats within the widest gap, the two rail bars and the `surface`, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/bed-geometry/createCribArchetype.ts#createCribArchetype`, which calls:

- `packages/archetypes/src/internal/bed-geometry/drawBed.ts#drawBed`, which holds the draw data for the `crib` kind.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/bed-geometry/createCribArchetype.ts#declareCrib`, which builds the declaration. The support's height, the rails' places, the slats' length and the posts' places are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). It calls `packages/archetypes/src/internal/bed-geometry/createCribArchetype.ts#declareBar`, `packages/archetypes/src/internal/bed-geometry/createCribArchetype.ts#declareSlat` and `packages/archetypes/src/internal/bed-geometry/createCribArchetype.ts#declareSlatRow`, which only build declarations.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The member sizes are authored estimates and the interior and gap limits are read. The slats' count and places, the meshes and the mass properties are computed by the model compiler.
