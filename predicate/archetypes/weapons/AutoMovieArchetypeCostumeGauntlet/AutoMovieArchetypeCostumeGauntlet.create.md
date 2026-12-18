# packages/archetypes/src/weapons/AutoMovieArchetypeCostumeGauntlet.ts#AutoMovieArchetypeCostumeGauntlet.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeCostumeGauntlet.ts#AutoMovieArchetypeCostumeGauntlet.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeCostumeGauntlet.ts#AutoMovieArchetypeCostumeGauntlet.create #4f211c1 Opened the function, createCostumeGauntletArchetype, createWornArmour, declareGauntlet, armourSleeve and deriveArmourSize. -->

A segmented hand covering of cuff, back, mitten fingers and thumb.

The forwarding factory `packages/archetypes/src/internal/costume-fittings/createCostumeGauntletArchetype.ts#createCostumeGauntletArchetype` restricts `createWornArmour` to `gauntlet`. After the model compiler's draw, `internal/costume-fittings/declareGauntlet.ts#declareGauntlet` declares six parts: the palm share and the other authored fractions of the drawn or worn size are each evaluated by `@automovie/core#AutoMovieCoreModelCompiler.derive` (model compiler) via `deriveArmourSize`, and `armourSleeve` shapes the cuff the same way. The result is compiled by `AutoMovieCoreModelCompiler.compile` behind `AutoMovieArchetype.compile` and returned as `AutoMovieArchetype.IConstruction`.
