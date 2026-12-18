# packages/archetypes/src/weapons/AutoMovieArchetypeBow.ts#AutoMovieArchetypeBow.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeBow.ts#AutoMovieArchetypeBow.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeBow.ts#AutoMovieArchetypeBow.create #1add02a Opened the function, createBowArchetype, declareHandBow, declareCrossbow, their tables, the Core draw and derive and AutoMovieArchetype.compile. -->

A virtual prop family with four silhouettes. It declares parts, joints that follow one another, string lines, contact sites and mass, and returns `AutoMovieArchetype.IConstruction`; posing the string is left to whoever moves the model.

The method forwards to `packages/archetypes/src/internal/archery-geometry/createBowArchetype.ts#createBowArchetype`, which has `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) select kind and catalogue entry and admit free sizes, then calls `declareHandBow.ts#declareHandBow` or `declareCrossbow.ts#declareCrossbow` in the same folder. Places that follow from drawn sizes, including the halves of the stave depth and of the bow length that both declarations ask of `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`, are laws evaluated by `AutoMovieCoreModelCompiler.derive` (model compiler). The crossbow's follow ratio divides two table constants.

`packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` passes the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler), which resolves anchors, joints and lines. The result carries Core's pose reader, `readArchetypeOperation` and the copying `createArchetypeBody`.
