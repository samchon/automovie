# packages/archetypes/src/props/household/AutoMovieArchetypeTissue.ts#AutoMovieArchetypeTissue.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeTissue.ts#AutoMovieArchetypeTissue.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeTissue.ts#AutoMovieArchetypeTissue.create #0600647 Opened the public file, createTissueArchetype, drawCareItem and the archetype compile path. -->

`create` is an archetype of a flat tissue. It declares one sheet, its centred precision `grip`, the upper `face`, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/handheld-accessories/createTissueArchetype.ts#createTissueArchetype`, which calls:

- `packages/archetypes/src/internal/handheld-accessories/drawCareItem.ts#drawCareItem`, which holds the draw data.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The drawn figures size the sheet as they are. The mesh and mass properties are computed by the model compiler.
