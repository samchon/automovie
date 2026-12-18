# packages/archetypes/src/props/equipment/AutoMovieArchetypeWalker.ts#AutoMovieArchetypeWalker.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeWalker.ts#AutoMovieArchetypeWalker.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeWalker.ts#AutoMovieArchetypeWalker.create #ccfedfd Opened the function, createWalkerArchetype with its local helper, drawMobilityAid, the Core law evaluator and AutoMovieArchetype.compile. -->

A walking frame family: four legs, a front bar, two side grips, their handle sites, a floor `tip` and the mass. It returns `AutoMovieArchetype.IConstruction` and declares nothing that walks.

The method forwards to `packages/archetypes/src/internal/mobility-aid-geometry/createWalkerArchetype.ts#createWalkerArchetype`. It reaches `mobility-aid-geometry/drawMobilityAid.ts#drawMobilityAid`, which arranges the walker bands, maker's models and handle height ranges into a draw request without computing; `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) for height, width, depth, diameter and mass; `@automovie/core#AutoMovieCoreModelCompiler.derive` (model compiler), through the file's `inside`, for the legs' two half spacings and top, each a span less half a tube, and for the grips' length, twice the half depth; and `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which calls `AutoMovieCoreModelCompiler.compile` (model compiler). The metal colour is a constant.

The tube radius, half the drawn diameter, is evaluated by `derive` from the law of `packages/archetypes/src/internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`, and the remaining legs mirror the two derived spacings by sign. The bar and grips run between leg anchors, which the compiler resolves with the meshes and mass properties.

After compilation the frame is held by an `AutoMovieArchetype`, whose constructor uses `AutoMovieCoreCompiledModel.prepare` and the reader's rest pose (model compiler) for parts and affordances, via `readArchetypeOperation`, and `createArchetypeBody` for a field-by-field copy of the body.
