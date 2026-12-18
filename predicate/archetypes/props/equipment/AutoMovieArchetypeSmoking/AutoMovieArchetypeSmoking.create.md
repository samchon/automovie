# packages/archetypes/src/props/equipment/AutoMovieArchetypeSmoking.ts#AutoMovieArchetypeSmoking.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeSmoking.ts#AutoMovieArchetypeSmoking.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeSmoking.ts#AutoMovieArchetypeSmoking.create #f4d1344 Opened the function, createSmokingArchetype, SMOKING_PRODUCERS, the cigarette and lighter producers, refuseArchetypeVariant and AutoMovieArchetype.compile. -->

A replay entry with two kinds, cigarette and lighter. It returns the chosen producer's `AutoMovieArchetype.IConstruction` and declares nothing itself; lighting and smoking are motions elsewhere.

The method forwards to `packages/archetypes/src/internal/handheld-accessories/createSmokingArchetype.ts#createSmokingArchetype`. Any other kind is refused by `internal/seeded-parameters/refuseArchetypeVariant.ts#refuseArchetypeVariant` (error data). `handheld-accessories/SMOKING_PRODUCERS.ts` (data) names `createCigaretteArchetype` and `createLighterArchetype`.

Both draw with `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) from `handheld-accessories/drawSmoking.ts#drawSmoking` and state sizes that follow from drawn ones to `AutoMovieCoreModelCompiler.derive` (model compiler); in the lighter these are the wheel radius, the body height and the places of the wheel, valve and flame, and in the cigarette it is the radius of both struts, written by `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`. Both end at `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` and so at `AutoMovieCoreModelCompiler.compile` (model compiler).

What `compile` wraps around the model is Core's pose reader, the rest pose from `readArchetypeOperation` and the copied body of `createArchetypeBody`.
