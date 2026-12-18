# packages/archetypes/src/props/household/AutoMovieArchetypeFoodPortion.ts#AutoMovieArchetypeFoodPortion.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeFoodPortion.ts#AutoMovieArchetypeFoodPortion.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeFoodPortion.ts#AutoMovieArchetypeFoodPortion.create #cc6116b Opened the public file, createFoodPortionArchetype and the archetype compile path. -->

`create` is an archetype of a plated steak, piece or morsel. It declares one slab, the `top` surface, the `base` and `pick` sockets, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/handheld-accessories/createFoodPortionArchetype.ts#createFoodPortionArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which takes the kind's recorded figures or refuses an unknown kind.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

Each size is a table entry. The mesh and mass properties are computed by the model compiler.
