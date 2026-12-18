# packages/archetypes/src/furniture/AutoMovieArchetypeBookcase.ts#AutoMovieArchetypeBookcase.create

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeBookcase.ts#AutoMovieArchetypeBookcase.create

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeBookcase.ts#AutoMovieArchetypeBookcase.create #2caea79 Opened the function, createBookcaseArchetype with declareBookcase, drawStorage, declareStorageFaces, STORAGE_BANDS, STORAGE_MODELS, STORAGE_UNITS and the archetype compile path. -->

`create` is an archetype family for an open floor bookcase. It declares two sides, a back, a plinth, a roof, five evenly spaced shelves with their `shelf<k>` sites, the `push` and `top` faces, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/storage-mechanisms/createBookcaseArchetype.ts#createBookcaseArchetype`, which calls:

- `packages/archetypes/src/internal/storage-mechanisms/drawStorage.ts#drawStorage`, which holds the draw data for the `bookcase` kind.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/storage-mechanisms/createBookcaseArchetype.ts#declareBookcase`, which builds the declaration. The boards' width and depth and the sides' and back's places are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). Its faces come from `packages/archetypes/src/internal/storage-mechanisms/declareStorageFaces.ts#declareStorageFaces`, whose face places are computed by the same `derive`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The shelf count, panel and plinth are authored estimates and the body size is read. The meshes, the shelves' even places and the mass properties are computed by the model compiler.
