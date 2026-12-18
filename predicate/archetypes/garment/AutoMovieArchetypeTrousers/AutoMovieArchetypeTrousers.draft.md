# packages/archetypes/src/garment/AutoMovieArchetypeTrousers.ts#AutoMovieArchetypeTrousers.draft

## @evidence ../../../../packages/archetypes/src/garment/AutoMovieArchetypeTrousers.ts#AutoMovieArchetypeTrousers.draft

<!-- @evidenceReview ../../../../packages/archetypes/src/garment/AutoMovieArchetypeTrousers.ts#AutoMovieArchetypeTrousers.draft #f0d8e02 Opened draft, declareTrousers with its piece, mouthWidth, waistRuns, quarters, wideWaist, drawn, inseam, outseam and limits helpers, trouserFigures, trouserPoints with its waistHandles, sideHandle, share, handle and dartPoints helpers, sewRuns, garmentLimits, the Titan, body, quarter and stand tables, and AutoMovieCoreGarmentCompiler.cut. -->

A garment family: trousers of four quarters with a cut-on waistband, with an optional dart in each quarter.

The function passes its input to `packages/archetypes/src/internal/garment-trousers/declareTrousers.ts#declareTrousers`, which builds an `IAutoMovieGarmentDeclaration` of the four pieces, the fork, waist, raise and turn unknowns with the lengths they fit, the seams, the held waist, the cuff passages and the admitted ranges.

The measures enter as figure formulas in `internal/garment-trousers/trouserFigures.ts#trouserFigures`: the seat, waist and crotch sums, each quarter's cut waist and whether it is wider than the seat, the dart's mouth places, the leg's knee and girths and the level widths. `internal/garment-trousers/trouserPoints.ts#trouserPoints` states the points and curves as shares of those figures and unknowns and of distances between points. The forms of a wide and a narrow waist are both declared, their constructions, runs, seam spans and fitted runs each under the quarter's condition. `sewRuns` and `garmentLimits` only list seams and ranges.

What the function itself decides from the input is which pieces of the leg exist, by whether the knee lies above the hem, and whether a quarter has a dart. Constant factors and mirrored signs are the only arithmetic on literals.

`@automovie/core#AutoMovieCoreGarmentCompiler.cut` (garment compiler, `cutGarment`) computes the figures, keeps the elements whose conditions hold, fits the unknowns, places the points, folds the darts, checks the ranges and sews the cloth.
