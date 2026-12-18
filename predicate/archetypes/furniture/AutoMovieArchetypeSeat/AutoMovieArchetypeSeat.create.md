# packages/archetypes/src/furniture/AutoMovieArchetypeSeat.ts#AutoMovieArchetypeSeat.create

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeSeat.ts#AutoMovieArchetypeSeat.create

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeSeat.ts#AutoMovieArchetypeSeat.create #770496e Opened the function, createSeat with drawSeat, declareSeat, declareOfficeBase, declareFootrests and declareBack, SEAT_BANDS, CREATE_SEAT_UNITS and the archetype compile path. -->

`create` is an archetype family of chairs, stools, benches and sofas. It declares the seat, its legs, base, back, arms and footrest, the seat, back, grip, arm, footrest and lying sites, mass, material and, for an authored fracture energy, the pieces that break off. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/seat-geometry/createSeat.ts#createSeat`, which calls:

- `packages/archetypes/src/internal/seat-geometry/createSeat.ts#drawSeat`, which holds the draw data: each kind's bands and the places it may have.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/seat-geometry/createSeat.ts#declareSeat`, which builds the declaration. The seat's width by places, the legs' insets, the arm sizes and places, the footrest's drop and the gross mass are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/internal/seat-geometry/createSeat.ts#declareOfficeBase` and `packages/archetypes/src/internal/seat-geometry/createSeat.ts#declareBack`, which only build declarations, and `packages/archetypes/src/internal/seat-geometry/createSeat.ts#declareFootrests`, whose half lengths and middles are computed by the same `derive`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The bands are read or recorded and the member sizes are constants, several marked picture only. The meshes, part places, fragments and mass properties are computed by the model compiler.
