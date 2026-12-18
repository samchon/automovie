# packages/archetypes/src/weapons/AutoMovieArchetypeCostumeGreave.ts#AutoMovieArchetypeCostumeGreave.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeCostumeGreave.ts#AutoMovieArchetypeCostumeGreave.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeCostumeGreave.ts#AutoMovieArchetypeCostumeGreave.create #e1f206d Opened the function, createCostumeGreaveArchetype, createWornArmour, declareLimbGuard, armourSleeve and deriveArmourSize. -->

An open oval shin tube carried on the lower leg.

It delegates to `packages/archetypes/src/internal/costume-fittings/createCostumeGreaveArchetype.ts#createCostumeGreaveArchetype`, hence `createWornArmour` with `greave` alone. `internal/costume-fittings/declareLimbGuard.ts#declareLimbGuard` takes the drawn record size, or for a wearer the shank length and a width of twice the sum of shank radius and gauge computed by the model compiler's `derive`; `armourSleeve` derives the inner wall. `@automovie/core#AutoMovieCoreModelCompiler.compile` (model compiler) builds the single part and wear socket, giving an `AutoMovieArchetype.IConstruction`.
