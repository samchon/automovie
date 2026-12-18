# packages/archetypes/src/props/container/AutoMovieArchetypeScenicBasket.ts#AutoMovieArchetypeScenicBasket.create

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeScenicBasket.ts#AutoMovieArchetypeScenicBasket.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeScenicBasket.ts#AutoMovieArchetypeScenicBasket.create #e858d1e Opened the public file, createScenicBasketArchetype with declareCoilBasket and declareFishBasket and their constants, drawScenicContainer, declareScenicStack, declareScenicSupport and the archetype compile path. -->

`create` is an archetype of a lidded coil basket or an open fish basket. It declares the stacked sections or the floor and eight flaring willow panels, the `top` or `inside` support, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/container-geometry/createScenicBasketArchetype.ts#createScenicBasketArchetype`, which calls:

- `packages/archetypes/src/internal/container-geometry/drawScenicContainer.ts#drawScenicContainer`, which holds the draw data.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/container-geometry/createScenicBasketArchetype.ts#declareCoilBasket`, which calls `packages/archetypes/src/internal/container-geometry/declareScenicStack.ts#declareScenicStack`.
- `packages/archetypes/src/internal/container-geometry/createScenicBasketArchetype.ts#declareFishBasket`, whose floor height, flare and section radii are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler).
- `packages/archetypes/src/internal/container-geometry/declareScenicSupport.ts#declareScenicSupport`, the supported rectangle of either form.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The meshes, part places and mass properties are computed by the model compiler.
