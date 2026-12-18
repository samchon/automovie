# packages/archetypes/src/props/container/AutoMovieArchetypePlankCoffer.ts#AutoMovieArchetypePlankCoffer.create

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypePlankCoffer.ts#AutoMovieArchetypePlankCoffer.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypePlankCoffer.ts#AutoMovieArchetypePlankCoffer.create #13faa2f Opened the public file, createPlankCofferArchetype with its plank table and lid share, drawScenicContainer, declareScenicSupport and the archetype compile path. -->

`create` is an archetype of a closed plank coffer. It declares three stacked planks, an overhanging lid, the `top` support, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/container-geometry/createPlankCofferArchetype.ts#createPlankCofferArchetype`, which calls:

- `packages/archetypes/src/internal/container-geometry/drawScenicContainer.ts#drawScenicContainer`, which holds the draw data.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes the plank sizes and the lid's height.
- `packages/archetypes/src/internal/container-geometry/declareScenicSupport.ts#declareScenicSupport`, the lid's supported rectangle.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The meshes, part places and mass properties are computed by the model compiler.
