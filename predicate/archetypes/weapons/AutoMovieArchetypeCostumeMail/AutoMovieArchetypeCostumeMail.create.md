# packages/archetypes/src/weapons/AutoMovieArchetypeCostumeMail.ts#AutoMovieArchetypeCostumeMail.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeCostumeMail.ts#AutoMovieArchetypeCostumeMail.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeCostumeMail.ts#AutoMovieArchetypeCostumeMail.create #d13b2bc Opened the function, createCostumeMailArchetype, createWornArmour, declareTorsoArmour and deriveArmourSize. -->

A sleeveless mail torso shell whose wall is derived from its recorded mass.

`packages/archetypes/src/internal/costume-fittings/createCostumeMailArchetype.ts#createCostumeMailArchetype` narrows `createWornArmour` to `mail`. In `declareTorsoArmour.ts#declareTorsoArmour` the cover area and the sheet thickness that weighs the mass are two laws handed to `@automovie/core#AutoMovieCoreModelCompiler.derive` (model compiler) through `deriveArmourSize`; the recorded `thickness` is that value, and no weave or wire is modelled. `AutoMovieArchetype.compile` runs `AutoMovieCoreModelCompiler.compile` (model compiler) and yields `AutoMovieArchetype.IConstruction`.
