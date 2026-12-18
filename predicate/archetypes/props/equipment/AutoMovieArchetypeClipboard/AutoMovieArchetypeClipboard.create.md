# packages/archetypes/src/props/equipment/AutoMovieArchetypeClipboard.ts#AutoMovieArchetypeClipboard.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeClipboard.ts#AutoMovieArchetypeClipboard.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeClipboard.ts#AutoMovieArchetypeClipboard.create #3fd04eb Opened the function, createClipboardArchetype, drawStationery and AutoMovieArchetype.compile. -->

A clipboard family of two catalogue models: one level board with an edge pinch, a writing `face` and a mass, returned as `AutoMovieArchetype.IConstruction`. It declares no motion.

The method passes its arguments to `packages/archetypes/src/internal/handheld-accessories/createClipboardArchetype.ts#createClipboardArchetype`, which calls `handheld-accessories/drawStationery.ts#drawStationery` to lay the stationery bands and models out as a draw request, `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) to pick the model's figures, and `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, hence `AutoMovieCoreModelCompiler.compile` (model compiler). The helper has no arithmetic: width, length and thickness enter the box, the grip and the face unchanged, and every place is an anchor on the board that the compiler resolves together with the mesh and mass properties.

The clipboard's object comes from the `AutoMovieArchetype` constructor, which holds Core's compiled board, prepares its reader, reads the closed pose it has (model compiler) with `readArchetypeOperation` and lets `createArchetypeBody` repeat the mass entries in `body`.
