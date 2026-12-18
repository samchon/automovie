# packages/archetypes/src/props/equipment/AutoMovieArchetypeStationery.ts#AutoMovieArchetypeStationery.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStationery.ts#AutoMovieArchetypeStationery.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeStationery.ts#AutoMovieArchetypeStationery.create #76f572f Opened the function, createStationeryArchetype, STATIONERY_PRODUCERS, the book, paper, pen and clipboard producers and AutoMovieArchetype.compile. -->

A replay entry for saved stationery: a book, a loose sheet, a pen, a clipboard or a folded map. It chooses a producer by the saved `kind` and returns that producer's `AutoMovieArchetype.IConstruction`, with no geometry and no motion here.

The method forwards to `packages/archetypes/src/internal/handheld-accessories/createStationeryArchetype.ts#createStationeryArchetype`. An unknown kind goes to `internal/seeded-parameters/refuseArchetypeVariant.ts#refuseArchetypeVariant` (error data). `paper` and `map` go to `handheld-accessories/createPaperArchetype.ts#createPaperArchetype` with the format named in `STATIONERY_PRODUCER_VARIANTS` (data). The rest are read from `STATIONERY_PRODUCERS`: `createBookArchetype`, `createPenArchetype` and `createClipboardArchetype`.

All four producers draw their sizes with `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) and compile with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, so with `AutoMovieCoreModelCompiler.compile` (model compiler). The book's front cover, what the back cover and one leaf leave of the thickness, comes from `AutoMovieCoreModelCompiler.derive` (model compiler), as do the sheet's and the map's half thickness and near pinch. The book's back cover, half its thickness, and the pen's barrel radius come through `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` to the same operation.

The finished archetype carries Core's prepared pose reader (model compiler), a rest pose through `readArchetypeOperation` and a body copied by `createArchetypeBody`.
