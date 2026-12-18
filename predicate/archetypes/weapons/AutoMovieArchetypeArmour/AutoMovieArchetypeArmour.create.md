# packages/archetypes/src/weapons/AutoMovieArchetypeArmour.ts#AutoMovieArchetypeArmour.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeArmour.ts#AutoMovieArchetypeArmour.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeArmour.ts#AutoMovieArchetypeArmour.create #f8adf93 Opened the function, createWornArmour, the five shell declarations, armourSleeve, deriveArmourSize and AutoMovieArchetype.compile. -->

Worn costume plate and mail shells chosen by kind, fitted or at a museum record's size.

The method calls `packages/archetypes/src/internal/costume-fittings/createWornArmour.ts#createWornArmour` with `ARMOUR_KINDS`. It resolves the record and every band with `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) over `ARMOUR_UNITS`, `ARMOUR_BANDS` and `ARMOUR_MODELS` (data). A switch then picks one declaration: `declareHelmet`, `declareBrimmedHelmet`, `declareTorsoArmour`, `declareGauntlet` or `declareLimbGuard`, the last two walled by `armourSleeve`. Sizes that follow from drawn dimensions or wearer measures, including a mail shirt's equivalent sheet, go through `internal/costume-fittings/deriveArmourSize.ts#deriveArmourSize`, which calls `AutoMovieCoreModelCompiler.derive` (model compiler) and passes no number through for a missing measure; `halveArmourSize.ts#halveArmourSize` sends each half size to the same operation, and the declarations only mirror those results about the origin. `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands parts, the wear socket and physics to `AutoMovieCoreModelCompiler.compile` (model compiler) and returns `AutoMovieArchetype.IConstruction`.
