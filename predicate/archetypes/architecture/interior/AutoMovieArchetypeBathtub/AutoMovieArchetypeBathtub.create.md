# packages/archetypes/src/architecture/interior/AutoMovieArchetypeBathtub.ts#AutoMovieArchetypeBathtub.create

## @evidence ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeBathtub.ts#AutoMovieArchetypeBathtub.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeBathtub.ts#AutoMovieArchetypeBathtub.create #ec80399 Opened the function, createBathtubArchetype, declareBathtub, drawSanitary, SANITARY_BANDS, SANITARY_UNITS, the china colour and the archetype compile path. -->

`create` is an archetype family. It declares a wall-backed bathtub: a floor slab and four walls as boxes, their anchors, the `rim`, `edge`, `top`, `bottom`, `seat` and `backrest` sites, its mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/plumbing-fixtures/createBathtubArchetype.ts#createBathtubArchetype`, which declares the bath and calls:

- `packages/archetypes/src/internal/plumbing-fixtures/drawSanitary.ts#drawSanitary`, which holds the request: the bathtub's read figures of `SANITARY_BANDS` and the units.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the dimensions.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes the end walls' width, the long walls' thickness, the floor slab's height and the seat's depth from the drawn dimensions.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

Where the walls, the floor and the sites stand, the mesh and the mass properties are computed by the model compiler.
