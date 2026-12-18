# packages/archetypes/src/weapons/AutoMovieArchetypeCostumeCuirass.ts#AutoMovieArchetypeCostumeCuirass.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeCostumeCuirass.ts#AutoMovieArchetypeCostumeCuirass.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeCostumeCuirass.ts#AutoMovieArchetypeCostumeCuirass.create #bf52d02 Opened the function, createCostumeCuirassArchetype, createWornArmour, declareTorsoArmour and deriveArmourSize. -->

A chest display shell with front, back, shoulder and side panels.

`packages/archetypes/src/internal/costume-fittings/createCostumeCuirassArchetype.ts#createCostumeCuirassArchetype` offers the single kind `cuirass` to `createWornArmour`, whose draw by `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) settles the catalogued record and plate gauge. The panel sizes come from `internal/costume-fittings/declareTorsoArmour.ts#declareTorsoArmour`, a declaration that asks `AutoMovieCoreModelCompiler.derive` through `deriveArmourSize` for each size following from the record or the torso measures. `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` compiles it (model compiler) into `AutoMovieArchetype.IConstruction`.
