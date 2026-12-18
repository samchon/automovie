# packages/archetypes/src/garment/AutoMovieArchetypeShirt.ts#AutoMovieArchetypeShirt.draft

## @evidence ../../../../packages/archetypes/src/garment/AutoMovieArchetypeShirt.ts#AutoMovieArchetypeShirt.draft

<!-- @evidenceReview ../../../../packages/archetypes/src/garment/AutoMovieArchetypeShirt.ts#AutoMovieArchetypeShirt.draft #5ab7ba1 Opened draft, declareShirt with its figures, pieces, limits, sewSide, sewArmhole and figure helpers, shirtWidths, shirtNeck, shirtCap, shirtArmhole, sewRuns, garmentLimits, the block, quarter and stand tables, and AutoMovieCoreGarmentCompiler.cut. -->

A garment family: an open-front shirt with a facing, a front, a back, two sleeve halves and two cuff halves on each side.

The function passes its input to `packages/archetypes/src/internal/garment-shirt/declareShirt.ts#declareShirt`, which builds an `IAutoMovieGarmentDeclaration` of the pieces, one cap unknown per side with the length it fits, the seams, the button closures, the cuff passages and the admitted ranges.

Nothing drafted from the input is evaluated there. The measures enter as figure formulas: the torso's levels, the neckline heights, the shoulder's slope, each side's pitch, girth, sleeve length, cuff sizes and sleeve roll, and from `internal/garment-shirt/shirtWidths.ts#shirtWidths` each side's chest, level, waist and hem widths, the narrowest level chosen by `leastBy`. `internal/garment-shirt/shirtNeck.ts#shirtNeck`, `internal/garment-shirt/shirtArmhole.ts#shirtArmhole` and `internal/garment-shirt/shirtCap.ts#shirtCap` state the points and curves, taking those figures, the cap's unknown height and distances between points. `sewRuns` and `garmentLimits` only list seams and ranges. Constant factors, mirrored signs and the order of the button stations are the only arithmetic or rearrangement on the input.

`@automovie/core#AutoMovieCoreGarmentCompiler.cut` (garment compiler, `cutGarment`) computes the figures, keeps the elements whose conditions hold, fits the cap heights, places the points and pieces, checks the ranges and sews the cloth.
