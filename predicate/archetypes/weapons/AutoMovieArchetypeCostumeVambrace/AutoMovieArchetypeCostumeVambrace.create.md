# packages/archetypes/src/weapons/AutoMovieArchetypeCostumeVambrace.ts#AutoMovieArchetypeCostumeVambrace.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeCostumeVambrace.ts#AutoMovieArchetypeCostumeVambrace.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeCostumeVambrace.ts#AutoMovieArchetypeCostumeVambrace.create #f914d41 Opened the function, createCostumeVambraceArchetype, createWornArmour, declareLimbGuard and armourSleeve. -->

A forearm sleeve of rigid costume plate, catalogued or measured to the wearer.

The entry point `packages/archetypes/src/internal/costume-fittings/createCostumeVambraceArchetype.ts#createCostumeVambraceArchetype` asks `createWornArmour` for `vambrace`. The same limb declaration as the shin piece, `declareLimbGuard.ts#declareLimbGuard`, here reads `forearmRadius` and `forearm` from the measures and computes the outer size with `@automovie/core#AutoMovieCoreModelCompiler.derive` (model compiler). Compilation is `AutoMovieCoreModelCompiler.compile` (model compiler), returning `AutoMovieArchetype.IConstruction`.
