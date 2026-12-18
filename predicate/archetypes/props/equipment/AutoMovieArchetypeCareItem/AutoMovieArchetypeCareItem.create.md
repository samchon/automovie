# packages/archetypes/src/props/equipment/AutoMovieArchetypeCareItem.ts#AutoMovieArchetypeCareItem.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeCareItem.ts#AutoMovieArchetypeCareItem.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeCareItem.ts#AutoMovieArchetypeCareItem.create #12042c5 Opened the function, createCareItemArchetype, the six producers, refuseArchetypeVariant and AutoMovieArchetype.compile. -->

A replay entry for six saved personal-care props. It selects the producer of the saved `kind` and returns its `AutoMovieArchetype.IConstruction`; the only change it makes to the recipe is leaving out `model` for the four kinds that have none.

The method forwards to `packages/archetypes/src/internal/seeded-parameters/createCareItemArchetype.ts#createCareItemArchetype`, whose table names `createTissueArchetype`, `createCombArchetype`, `createToothbrushArchetype`, `createSqueezeTubeArchetype`, `createShavingRazorArchetype` and `createLipstickArchetype`, all in `internal/handheld-accessories/`. A kind outside the table is refused by `seeded-parameters/refuseArchetypeVariant.ts#refuseArchetypeVariant` (error data).

Each producer draws through `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) from `handheld-accessories/drawCareItem.ts#drawCareItem`. Sizes that follow from a drawn one, such as the comb's spine and teeth, the tube's body and cap or the razor's handle and head, come from `AutoMovieCoreModelCompiler.derive` (model compiler), and the toothbrush, tube, razor and lipstick radii, halves of the drawn width, reach it through `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`. The declaration then reaches `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` and `AutoMovieCoreModelCompiler.compile` (model compiler), which place the parts, joints and sites and compute the mass properties.

Behind `compile` are only `AutoMovieCoreCompiledModel.prepare` (model compiler), `readArchetypeOperation` for the rest pose and `createArchetypeBody`, which copies.
