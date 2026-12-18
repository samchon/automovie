# packages/archetypes/src/props/equipment/AutoMovieArchetypeMobilityAid.ts#AutoMovieArchetypeMobilityAid.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeMobilityAid.ts#AutoMovieArchetypeMobilityAid.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeMobilityAid.ts#AutoMovieArchetypeMobilityAid.create #9f65ca7 Opened the function, createMobilityAidArchetype, the cane, walker and infusion stand producers and AutoMovieArchetype.compile. -->

A replay entry for a saved walking aid. It picks the cane, walker or infusion stand producer by `kind` and returns that `AutoMovieArchetype.IConstruction`; it has no size, contact or motion of its own.

The method forwards to `packages/archetypes/src/internal/mobility-aid-geometry/createMobilityAidArchetype.ts#createMobilityAidArchetype`. A kind without a band row is refused through `internal/seeded-parameters/refuseArchetypeVariant.ts#refuseArchetypeVariant` (error data). The three branches call `createCaneArchetype`, `createWalkerArchetype` and `createInfusionStandArchetype` in the same folder.

The producers admit and draw with `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler), state dependent lengths, the tube radii among them through `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`, as laws for `AutoMovieCoreModelCompiler.derive` (model compiler) and hand their declarations to `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, where `AutoMovieCoreModelCompiler.compile` (model compiler) builds the frame and its contacts.

Construction of the returned object is Core's prepared pose reader (model compiler), `readArchetypeOperation` at rest and a copied body from `createArchetypeBody`.
