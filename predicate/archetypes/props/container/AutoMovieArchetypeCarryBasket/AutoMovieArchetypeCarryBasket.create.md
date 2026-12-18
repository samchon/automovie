# packages/archetypes/src/props/container/AutoMovieArchetypeCarryBasket.ts#AutoMovieArchetypeCarryBasket.create

## @evidence ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeCarryBasket.ts#AutoMovieArchetypeCarryBasket.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/container/AutoMovieArchetypeCarryBasket.ts#AutoMovieArchetypeCarryBasket.create #3987158 Opened the public file, createCarryBasketArchetype with its bar declaration, drawTray, declareTrayWell and the archetype compile path. -->

`create` is an archetype of a carry basket. It declares the floor, walls, a bar on two posts over the walls, the `inside` surface and the `handle` bar, mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/tableware-geometry/createCarryBasketArchetype.ts#createCarryBasketArchetype`, which calls:

- `packages/archetypes/src/internal/tableware-geometry/drawTray.ts#drawTray`, which holds the draw data: the basket's catalogue bodies and bands.
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which admits the authored values and draws the rest.
- `packages/archetypes/src/internal/tableware-geometry/declareTrayWell.ts#declareTrayWell`, whose wall sizes are computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The same law gives the bar's clear length.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The post and bar radii and the clearance are estimate constants. The meshes, part places and mass properties are computed by the model compiler.
