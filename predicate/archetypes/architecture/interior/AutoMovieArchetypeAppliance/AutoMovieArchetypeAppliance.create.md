# packages/archetypes/src/architecture/interior/AutoMovieArchetypeAppliance.ts#AutoMovieArchetypeAppliance.create

## @evidence ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeAppliance.ts#AutoMovieArchetypeAppliance.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/architecture/interior/AutoMovieArchetypeAppliance.ts#AutoMovieArchetypeAppliance.create #7c2f1d8 Opened the function, createApplianceArchetype and the four producers it selects with their declarations, drawAppliance, APPLIANCE_BANDS, APPLIANCE_LOOK and the archetype compile path. -->

`create` reads a saved appliance recipe. It declares nothing of its own and states no motion; it returns the `AutoMovieArchetype.IConstruction` of the recipe's kind.

It calls `packages/archetypes/src/internal/cabinet-and-appliance/createApplianceArchetype.ts#createApplianceArchetype`, which only selects a producer by `params.kind`:

- `createRefrigeratorArchetype.ts#createRefrigeratorArchetype`, `createRangeArchetype.ts#createRangeArchetype`, `createMicrowaveArchetype.ts#createMicrowaveArchetype` or `createWashingMachineArchetype.ts#createWashingMachineArchetype`, all beside it.

Each producer holds its appliance's read figures, asks `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) for the dimensions through `drawAppliance.ts#drawAppliance`, has every value that depends on them computed by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), and hands its declaration to `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which the model compiler compiles.
