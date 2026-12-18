# packages/archetypes/src/architecture/building/AutoMovieArchetypeWall.ts#AutoMovieArchetypeWall.create

## @evidence ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeWall.ts#AutoMovieArchetypeWall.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/building/AutoMovieArchetypeWall.ts#AutoMovieArchetypeWall.create #105541f Opened the function, createWallArchetype, declareWall, WALL_BANDS, WALL_MASONRY_MODULE and the archetype compile path. -->

`create` is an archetype family of two kinds. It declares a full or low wall on the floor, its `face` and `top` sites and a low wall's `seat`, mass and material, and for an authored breach the masonry blocks that break off. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/mounted-fixtures/createWallArchetype.ts#createWallArchetype`, which states the kind choice and calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the dimensions.
- `packages/archetypes/src/internal/seeded-parameters/refuseArchetypeOperation.ts#refuseArchetypeOperation`, which returns the refusal of a breach authored without its fracture energy. It calls `packages/archetypes/src/internal/seeded-parameters/createArchetypeError.ts#createArchetypeError`, which holds the finding's fields (it calls `describeArchetypeFeasibility` only for a finding that states a feasible range, which this one does not), and `packages/archetypes/src/internal/seeded-parameters/refusedArchetypeConstruction.ts#refusedArchetypeConstruction`, which copies the finding into the failed result with its input path. Neither computes a model value.
- `packages/archetypes/src/internal/mounted-fixtures/declareWall.ts#declareWall`, which builds the declaration. The face's and ledge's places at half the height and half the thickness are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The breach is declared as a masonry shape.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

When that compile refuses, `createWallArchetype` renames the compiler's finding to the wall's own parameter, `fractureEnergy` or `breach`; it decides no value.

The masonry courses, fragments and mass properties are computed by the model compiler.
