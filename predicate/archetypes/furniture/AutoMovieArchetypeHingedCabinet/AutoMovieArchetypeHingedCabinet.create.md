# packages/archetypes/src/furniture/AutoMovieArchetypeHingedCabinet.ts#AutoMovieArchetypeHingedCabinet.create

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeHingedCabinet.ts#AutoMovieArchetypeHingedCabinet.create

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeHingedCabinet.ts#AutoMovieArchetypeHingedCabinet.create #7602d84 Opened the function, createHingedCabinetArchetype, declareWardrobe, declareLocker, drawStorage, declareStorageFaces, STORAGE_BANDS, STORAGE_MODELS, STORAGE_UNITS and the archetype compile path. -->

`create` is an archetype family for a two-door wardrobe or a single-tier locker. It declares the body and leaves, door hinges, pull handles or the hat shelf, the `push` and `top` faces, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/storage-mechanisms/createHingedCabinetArchetype.ts#createHingedCabinetArchetype`, which calls:

- `packages/archetypes/src/internal/storage-mechanisms/drawStorage.ts#drawStorage`, which holds the draw data for the kind and its catalogue models.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/storage-mechanisms/declareWardrobe.ts#declareWardrobe` for a wardrobe, which builds its declaration with the carcass, leaf and pull figures computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/internal/storage-mechanisms/declareLocker.ts#declareLocker` for a locker, which builds its declaration with the inside sizes, leg places and full height computed by the same `derive`.
- `packages/archetypes/src/internal/storage-mechanisms/declareStorageFaces.ts#declareStorageFaces`, called by both, whose face places are computed by the same `derive`.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The door, pull and panel figures are authored estimates, and the hinge angles, locker sizes and shelf height are read. The meshes, joint frames and mass properties are computed by the model compiler.
