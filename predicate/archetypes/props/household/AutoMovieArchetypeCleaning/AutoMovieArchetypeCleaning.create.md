# packages/archetypes/src/props/household/AutoMovieArchetypeCleaning.ts#AutoMovieArchetypeCleaning.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeCleaning.ts#AutoMovieArchetypeCleaning.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeCleaning.ts#AutoMovieArchetypeCleaning.create #5a3fe0b Opened the public file, createCleaningArchetype and the archetype compile path. -->

`create` is an archetype of a folded cloth or a sponge. It declares one box, its `grip` hold, the downward `face`, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/handheld-accessories/createCleaningArchetype.ts#createCleaningArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest within the kind's bands.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The drawn figures are used as they are. The mesh and mass properties are computed by the model compiler.
