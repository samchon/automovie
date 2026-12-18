# packages/archetypes/src/weapons/AutoMovieArchetypeWeaponLoop.ts#AutoMovieArchetypeWeaponLoop.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeWeaponLoop.ts#AutoMovieArchetypeWeaponLoop.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeWeaponLoop.ts#AutoMovieArchetypeWeaponLoop.create #b289b16 Opened the function, createWeaponLoopArchetype, declareWeaponLoop, its data tables and AutoMovieArchetype.compile. -->

A leather carrier worn for a stage club, either a hanging ring at the belt or a long channel on the back.

`packages/archetypes/src/internal/costume-fittings/createWeaponLoopArchetype.ts#createWeaponLoopArchetype` resolves kind, catalogued ring and free dimensions with `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) over `WEAPON_LOOP_BANDS`, `WEAPON_LOOP_MODELS` and `WEAPON_LOOP_UNITS` (data). `declareWeaponLoop.ts#declareWeaponLoop` declares four walls, a strap, two sites and leather mass; the outer span and half aperture that place them are laws evaluated by `AutoMovieCoreModelCompiler.derive` (model compiler). `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` calls `AutoMovieCoreModelCompiler.compile` (model compiler) and returns `AutoMovieArchetype.IConstruction`.
