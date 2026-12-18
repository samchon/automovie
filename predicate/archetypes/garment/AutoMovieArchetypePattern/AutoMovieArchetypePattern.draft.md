# packages/archetypes/src/garment/AutoMovieArchetypePattern.ts#AutoMovieArchetypePattern.draft

## @evidence ../../../../packages/archetypes/src/garment/AutoMovieArchetypePattern.ts#AutoMovieArchetypePattern.draft

<!-- @evidenceReview ../../../../packages/archetypes/src/garment/AutoMovieArchetypePattern.ts#AutoMovieArchetypePattern.draft #f1dd01d Opened draft, declareBlocks and its share helper, garmentLimits, AutoMovieCoreGarmentCompiler.cut, cutGarment, checkGarmentReferences, checkGarmentLimits and evaluateGarmentFigures. -->

A garment family that declares unsewn blocks and returns their cut.

The function calls `packages/archetypes/src/internal/garment-pattern/declareBlocks.ts#declareBlocks`, which builds an `IAutoMovieGarmentDeclaration`: one four-run piece per block, its dart, and two figures per block, the hem and the cut waist as the sum of waist, ease and dart intake. Corners and the dart's station are declared as shares of those figures, by the file's own `share`, which only forms a coordinate. The admitted ranges come from `internal/garment-pattern/garmentLimits.ts#garmentLimits`, which lists the input values, and from stated bounds that compare the ease with the negated waist.

`@automovie/core#AutoMovieCoreGarmentCompiler.cut` (garment compiler, through `cutGarment`) computes the figures in `evaluateGarmentFigures`, checks the ranges, places the points, traces the pieces and mirrors the coordinates it needs. The result is its `IAutoMovieGarmentCut` or its findings.
