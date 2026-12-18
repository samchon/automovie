# packages/archetypes/src/architecture/interior/AutoMovieArchetypeRefrigerator.ts#AutoMovieArchetypeRefrigerator.create

## @evidence ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeRefrigerator.ts#AutoMovieArchetypeRefrigerator.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeRefrigerator.ts#AutoMovieArchetypeRefrigerator.create #33892a5 Opened the function, createRefrigeratorArchetype, declareRefrigerator, drawAppliance, APPLIANCE_BANDS, APPLIANCE_UNITS, APPLIANCE_LOOK, ADA_RANGES and the archetype compile path. -->

`create` is an archetype family. It declares a fridge-freezer: the freezer block, the fridge's walls, a shelf repeated four times, two hinged doors with handle bars, the handle and shelf sites, its mass and material. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It calls `packages/archetypes/src/internal/cabinet-and-appliance/createRefrigeratorArchetype.ts#createRefrigeratorArchetype`, which holds the freezer's share, the shelf count and the door's opening and calls:

- `packages/archetypes/src/internal/cabinet-and-appliance/drawAppliance.ts#drawAppliance`, which holds the request with the refrigerator's figures of `APPLIANCE_BANDS`, the pull height's range among them, for `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler).
- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), which computes the carcass and shelf depths, the freezer's and fridge's heights, the inner width and clear height, and the handle bars' places from the drawn cabinet and pull height.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The shelves' places along the clear height, the hinge frames and the mass properties are computed by the model compiler.
