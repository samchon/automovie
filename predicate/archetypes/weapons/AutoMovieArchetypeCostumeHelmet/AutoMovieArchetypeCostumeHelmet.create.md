# packages/archetypes/src/weapons/AutoMovieArchetypeCostumeHelmet.ts#AutoMovieArchetypeCostumeHelmet.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeCostumeHelmet.ts#AutoMovieArchetypeCostumeHelmet.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeCostumeHelmet.ts#AutoMovieArchetypeCostumeHelmet.create #59d69e0 Opened the function, createCostumeHelmetArchetype, createWornArmour, declareHelmet, declareBrimmedHelmet and deriveArmourSize. -->

A head shell in one of three outlines: open face, closed face or brimmed.

The function calls `packages/archetypes/src/internal/costume-fittings/createCostumeHelmetArchetype.ts#createCostumeHelmetArchetype`, which passes `COSTUME_HELMET_KINDS` (data) to `createWornArmour`. Open and closed outlines are declared by `declareHelmet.ts#declareHelmet` with arcs from `HELMET_COVER` (data), the brimmed one by `declareBrimmedHelmet.ts#declareBrimmedHelmet`. Their bowl radii, fitted envelope and brim bore are laws evaluated by `@automovie/core#AutoMovieCoreModelCompiler.derive` through `deriveArmourSize`. The model compiler then draws nothing further and `AutoMovieCoreModelCompiler.compile` finishes the model returned as `AutoMovieArchetype.IConstruction`.
