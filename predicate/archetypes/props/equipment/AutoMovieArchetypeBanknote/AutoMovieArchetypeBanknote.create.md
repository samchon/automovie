# packages/archetypes/src/props/equipment/AutoMovieArchetypeBanknote.ts#AutoMovieArchetypeBanknote.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeBanknote.ts#AutoMovieArchetypeBanknote.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeBanknote.ts#AutoMovieArchetypeBanknote.create #8136ab7 Opened the function, createBanknoteArchetype, BANKNOTE, declareTabletopSites, readArchetypeOperation and AutoMovieArchetype.compile. -->

A banknote family of one measured note. It declares a thin paper box lying on its underside, the shared tabletop pinch and stacking sockets and the mass, and returns the compiled `AutoMovieArchetype`. Counting and handing over are not declared.

The method calls `packages/archetypes/src/internal/handheld-accessories/createBanknoteArchetype.ts#createBanknoteArchetype`, which copies length, width, thickness and mass out of `handheld-accessories/BANKNOTE.ts#BANKNOTE`, obtains site data from `handheld-accessories/declareTabletopSites.ts#declareTabletopSites`, hands the declaration to `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` (ending in `@automovie/core#AutoMovieCoreModelCompiler.compile`, the model compiler) and unwraps it with `seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation`. There is no operator in any of these steps: the recorded figures are placed in the box and the sites as they are, and the compiler builds the mesh, the frames and the mass properties.

The note's archetype constructor, reached from `compile`, prepares Core's reader of it, takes the flat rest pose (model compiler) and copies its paper body with `model-assembly/createArchetypeBody.ts#createArchetypeBody`.
