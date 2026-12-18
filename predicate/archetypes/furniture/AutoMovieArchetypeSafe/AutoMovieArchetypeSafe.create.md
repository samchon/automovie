# packages/archetypes/src/furniture/AutoMovieArchetypeSafe.ts#AutoMovieArchetypeSafe.create

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeSafe.ts#AutoMovieArchetypeSafe.create

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeSafe.ts#AutoMovieArchetypeSafe.create #b7740e3 Opened the function, createSafeArchetype with declareSafe, SAFE_BANDS, SAFE_UNITS and the archetype compile path. -->

`create` is an archetype family for a closed steel safe. It declares the body, two stiles, two rails and the door slab, their connections, the `door` hinge frame with no travel, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/storage-mechanisms/createSafeArchetype.ts#createSafeArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits and draws the catalogue figures from their bands.
- `packages/archetypes/src/internal/storage-mechanisms/createSafeArchetype.ts#declareSafe`, which builds the declaration. The body's depth, a stile's width and a rail's height are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

Every dimension is read from one catalogue record. The meshes, part places, hinge frame and mass properties are computed by the model compiler.
