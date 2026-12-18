# packages/archetypes/src/architecture/structure/AutoMovieArchetypeBin.ts#AutoMovieArchetypeBin.create

## @evidence ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeBin.ts#AutoMovieArchetypeBin.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/structure/AutoMovieArchetypeBin.ts#AutoMovieArchetypeBin.create #cb3c87f Opened the function, createBinArchetype, declareBin, BIN_MODELS, BIN_ESTIMATES and the archetype compile path. -->

`create` is an archetype family of two kinds. It declares a two-wheeled bin or a front-load dumpster: body, lid and its hinge, the `front` surface, and a wheeled bin's wheels and `handle` bar or a dumpster's hopper, with mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/mounted-fixtures/createBinArchetype.ts#createBinArchetype`, which states the kind and model choices over `BIN_MODELS` and calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws the model's figures.
- `packages/archetypes/src/internal/mounted-fixtures/declareBin.ts#declareBin`, which builds the declaration. A dumpster's body and hopper sizes, a wheeled bin's lid height, wheel radius and handle places, and the places at half the depth and height are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The dumpster lid's and the bar's thickness are authored constants. The part places, joint frame and mass properties are computed by the model compiler.
