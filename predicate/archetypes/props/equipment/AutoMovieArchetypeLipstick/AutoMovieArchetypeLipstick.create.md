# packages/archetypes/src/props/equipment/AutoMovieArchetypeLipstick.ts#AutoMovieArchetypeLipstick.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeLipstick.ts#AutoMovieArchetypeLipstick.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeLipstick.ts#AutoMovieArchetypeLipstick.create #cd75036 Opened the function, createLipstickArchetype, drawCareItem, the Core law evaluator, AutoMovieArchetype.compile and its constructor, and createArchetypeBody. -->

A lipstick family: a case strut, its exposed bullet, a precision `grip`, the tip's `face` and a mass, as `AutoMovieArchetype.IConstruction`. Applying it is not declared.

`create` forwards to `packages/archetypes/src/internal/handheld-accessories/createLipstickArchetype.ts#createLipstickArchetype`. It asks `handheld-accessories/drawCareItem.ts#drawCareItem` for the request data, `AutoMovieCoreModelCompiler.draw` (model compiler) for length, case diameter and mass, and `AutoMovieCoreModelCompiler.derive` (model compiler) for the case's length under the constant bullet and the bullet's radius as its stated share of the diameter. The case radius is the drawn diameter's half, stated through `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` and evaluated by the same `derive`. `AutoMovieArchetype.compile` reaches `AutoMovieCoreModelCompiler.compile` (model compiler); the constructor then takes `AutoMovieCoreCompiledModel.prepare`'s reader and rest pose through `readArchetypeOperation` and copies the body with `createArchetypeBody`.
