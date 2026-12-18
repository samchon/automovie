# packages/archetypes/src/props/household/AutoMovieArchetypeComb.ts#AutoMovieArchetypeComb.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeComb.ts#AutoMovieArchetypeComb.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeComb.ts#AutoMovieArchetypeComb.create #09bb5c9 Opened the public file, createCombArchetype, drawCareItem and the archetype compile path. -->

`create` is an archetype of a pocket comb. It declares a spine over one block of teeth, the lateral `grip`, the `face` ledge, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/handheld-accessories/createCombArchetype.ts#createCombArchetype`, which calls:

- `packages/archetypes/src/internal/handheld-accessories/drawCareItem.ts#drawCareItem`, which holds the draw data.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes the spine and teeth heights and the teeth's width.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The meshes, part places and mass properties are computed by the model compiler.
