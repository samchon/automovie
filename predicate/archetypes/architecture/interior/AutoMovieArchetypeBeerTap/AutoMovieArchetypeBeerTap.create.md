# packages/archetypes/src/architecture/interior/AutoMovieArchetypeBeerTap.ts#AutoMovieArchetypeBeerTap.create

## @evidence ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeBeerTap.ts#AutoMovieArchetypeBeerTap.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeBeerTap.ts#AutoMovieArchetypeBeerTap.create #eef5951 Opened the function, createBeerTap, BEER_TAP_BANDS, BEER_TAP_UNITS and the archetype compile path. -->

`create` is an archetype family. It declares a two-faucet beer tower: a base and column, a tee head, each faucet's body, spout and lever stud, the spout sockets and lever handles, its mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/plumbing-fixtures/createBeerTap.ts#createBeerTap`, which holds the tower's and faucet's read sizes and calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the one free dimension, the mass, from `BEER_TAP_BANDS` with `BEER_TAP_UNITS`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

Every size and offset in the declaration comes from the sheets' fixed figures, so no value changes with a drawn measure, a neighbour or a scene. The struts' frames, the mesh and the mass properties are computed by the model compiler.
