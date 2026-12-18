# packages/archetypes/src/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.create

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.create

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.create #5741e3f Opened the function, createStorageArchetype, createBookcaseArchetype, createDrawerUnitArchetype, createHingedCabinetArchetype, declareWardrobe, declareLocker, declareStorageFaces, drawStorage and the archetype compile path. -->

`create` is an archetype family that replays a saved storage selector. It declares nothing of its own: the declaration is the one of the bookcase, drawer unit or hinged cabinet the `kind` names. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/storage-mechanisms/createStorageArchetype.ts#createStorageArchetype`, which calls one of:

- `packages/archetypes/src/internal/storage-mechanisms/createBookcaseArchetype.ts#createBookcaseArchetype`, whose `declareBookcase` builds the open shelves.
- `packages/archetypes/src/internal/storage-mechanisms/createDrawerUnitArchetype.ts#createDrawerUnitArchetype`, whose `declareDrawerUnit` builds a chest or filing cabinet.
- `packages/archetypes/src/internal/storage-mechanisms/createHingedCabinetArchetype.ts#createHingedCabinetArchetype`, which builds a wardrobe with `packages/archetypes/src/internal/storage-mechanisms/declareWardrobe.ts#declareWardrobe` or a locker with `packages/archetypes/src/internal/storage-mechanisms/declareLocker.ts#declareLocker`.

Each takes its draw data from `packages/archetypes/src/internal/storage-mechanisms/drawStorage.ts#drawStorage`, draws with `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw`, computes its sizes and places with `AutoMovieCoreModelCompiler.derive`, takes its faces from `packages/archetypes/src/internal/storage-mechanisms/declareStorageFaces.ts#declareStorageFaces` and hands the declaration through `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` to `AutoMovieCoreModelCompiler.compile` (all model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
