# packages/archetypes/src/props/container/AutoMovieArchetypeScenicContainer.ts#AutoMovieArchetypeScenicContainer.create

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeScenicContainer.ts#AutoMovieArchetypeScenicContainer.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeScenicContainer.ts#AutoMovieArchetypeScenicContainer.create #0c849de Opened the public file, createScenicContainer, the cargo pod, plank coffer, molded crate and scenic basket factories, drawScenicContainer, declareScenicStack, declareScenicSupport and the archetype compile path. -->

`create` replays a saved scenic container of five kinds. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/container-geometry/createScenicContainer.ts#createScenicContainer`, which selects by kind one of:

- `packages/archetypes/src/internal/container-geometry/createCargoPodArchetype.ts#createCargoPodArchetype`, told the pod is saved, so it has no `mount`.
- `packages/archetypes/src/internal/container-geometry/createPlankCofferArchetype.ts#createPlankCofferArchetype`, the closed coffer.
- `packages/archetypes/src/internal/container-geometry/createMoldedCrateArchetype.ts#createMoldedCrateArchetype`, the ribbed crate.
- `packages/archetypes/src/internal/container-geometry/createScenicBasketArchetype.ts#createScenicBasketArchetype`, the coil and fish baskets.

Each calls `packages/archetypes/src/internal/container-geometry/drawScenicContainer.ts#drawScenicContainer` for the draw data and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler). Their runtime sizes are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), some inside `packages/archetypes/src/internal/container-geometry/declareScenicStack.ts#declareScenicStack`; supports come from `packages/archetypes/src/internal/container-geometry/declareScenicSupport.ts#declareScenicSupport`. Each ends in `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The meshes, part places and mass properties are computed by the model compiler.
