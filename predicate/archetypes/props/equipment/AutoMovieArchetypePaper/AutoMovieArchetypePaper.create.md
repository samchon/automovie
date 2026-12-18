# packages/archetypes/src/props/equipment/AutoMovieArchetypePaper.ts#AutoMovieArchetypePaper.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypePaper.ts#AutoMovieArchetypePaper.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypePaper.ts#AutoMovieArchetypePaper.create #7666318 Opened the overloads and implementation, createPaperArchetype, drawStationery, refuseArchetypeVariant, the Core law evaluator and AutoMovieArchetype.compile. -->

A paper family with two formats, a loose sheet and a map with one folding panel. It declares the layer or layers, the map's hinge with its axis, travel and carried part, the pinches, the writing `face` and a paper mass, and returns `AutoMovieArchetype.IConstruction`. The hinge is a declared freedom; nothing turns it here.

All overloads share one body that forwards to `packages/archetypes/src/internal/handheld-accessories/createPaperArchetype.ts#createPaperArchetype`. An unknown format is refused through `seeded-parameters/refuseArchetypeVariant.ts#refuseArchetypeVariant`, which only builds the finding. Otherwise the helper calls `handheld-accessories/drawStationery.ts#drawStationery` (request data), `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) for width, length, thickness and mass, `@automovie/core#AutoMovieCoreModelCompiler.derive` (model compiler) for half the closed thickness and for the near pinch's place along the sheet, and `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which calls `AutoMovieCoreModelCompiler.compile` (model compiler).

The rest selects between the two formats. Meshes, layer placement, joint and site frames and mass properties belong to the compiler.

For either format the `AutoMovieArchetype` constructor asks `AutoMovieCoreCompiledModel.prepare` for the reader that would later turn the map's fold, takes only its pose at zero travel (model compiler) through `readArchetypeOperation`, and copies the body with `createArchetypeBody`.
