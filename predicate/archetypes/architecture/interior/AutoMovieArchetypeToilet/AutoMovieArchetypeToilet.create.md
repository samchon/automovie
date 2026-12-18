# packages/archetypes/src/architecture/interior/AutoMovieArchetypeToilet.ts#AutoMovieArchetypeToilet.create

## @evidence ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeToilet.ts#AutoMovieArchetypeToilet.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeToilet.ts#AutoMovieArchetypeToilet.create #10603d0 Opened the function, createToiletArchetype with its declareToilet, drawSanitary, SANITARY_BANDS, SANITARY_UNITS, SANITARY_CONSTRUCTION_ESTIMATES, SANITARY_CONSTRUCTION_CHINA, SANITARY_CONSTRUCTION_LIFT and the archetype compile path. -->

`create` is an archetype family. It declares a wall-backed toilet: the bowl standing off the wall, the seat ring, the lid standing open and the tank, the `lid` hinge, the `seat` offer, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/plumbing-fixtures/createToiletArchetype.ts#createToiletArchetype`, which calls:

- `packages/archetypes/src/internal/plumbing-fixtures/drawSanitary.ts#drawSanitary`, which holds data: the draw over the toilet's bands.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the dimensions.
- its local `declareToilet`, which builds the declaration. The bowl's height under the ring, its depth off the wall and the tank's height are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The ring's, lid's and stand-off sizes are authored constants. The part places, the joint frame and the mass properties are computed by the model compiler.
