# packages/archetypes/src/weapons/AutoMovieArchetypeWeaponRack.ts#AutoMovieArchetypeWeaponRack.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeWeaponRack.ts#AutoMovieArchetypeWeaponRack.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeWeaponRack.ts#AutoMovieArchetypeWeaponRack.create #e68d34b Opened the function, createWeaponRackArchetype, declareWeaponRack, its data tables and AutoMovieArchetype.compile. -->

A display stand of base, two posts and a top rail with six numbered resting places.

The function calls `packages/archetypes/src/internal/costume-fittings/createWeaponRackArchetype.ts#createWeaponRackArchetype`. The catalogued stand and its mass band are drawn by `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) from `WEAPON_RACK_MODELS`, `WEAPON_RACK_BANDS` and `WEAPON_RACK_UNITS` (data). In `declareWeaponRack.ts#declareWeaponRack` the clear length between posts, the bay width and the post height follow from the drawn width and height through `AutoMovieCoreModelCompiler.derive` (model compiler); the slots are declared as a spread along a line, which the model compiler places. `AutoMovieArchetype.compile` then uses `AutoMovieCoreModelCompiler.compile` and returns `AutoMovieArchetype.IConstruction`.
