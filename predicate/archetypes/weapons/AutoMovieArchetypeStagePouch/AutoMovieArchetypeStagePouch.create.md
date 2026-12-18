# packages/archetypes/src/weapons/AutoMovieArchetypeStagePouch.ts#AutoMovieArchetypeStagePouch.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStagePouch.ts#AutoMovieArchetypeStagePouch.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStagePouch.ts#AutoMovieArchetypeStagePouch.create #0959ebb Opened the function, createStagePouchArchetype, declareCartridgeBox, its place and flap tables and AutoMovieArchetype.compile. -->

A costume box prop with a hinged lid, numbered display places and hanger hooks.

The function calls `packages/archetypes/src/internal/stage-mechanisms/createStagePouchArchetype.ts#createStagePouchArchetype`, which draws through `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler). `internal/costume-fittings/declareCartridgeBox.ts#declareCartridgeBox` declares the two boxes, one hinge and the sites; it takes the first counted entries of the stored grid `CARTRIDGE_BOX_PLACES`, so no position is computed from a size. `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler) and returns the construction.
