# packages/archetypes/src/garment/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.draft

## @evidence ../../../../packages/archetypes/src/garment/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.draft

<!-- @evidenceReview ../../../../packages/archetypes/src/garment/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.draft #82a7e03 Opened draft, declareSkirt, skirtTop, skirtPoints with its dart, share and third helpers, sewRuns, garmentLimits, the quarter and stand tables, AutoMovieCoreGarmentCompiler.cut, cutGarment, evaluateGarmentFigures and selectGarmentDeclaration. -->

A garment family: a skirt of a front and a back with a dart in each quarter that leaves cloth for one.

The function passes its input to `packages/archetypes/src/internal/garment-skirt/declareSkirt.ts#declareSkirt`, which builds an `IAutoMovieGarmentDeclaration` of two pieces, four waist unknowns with the lengths they fit, two eased side seams, the held waist and the admitted ranges.

Nothing drafted from the input is evaluated there. The arcs and the hip's drop enter as `ISkirtDraft` formulas; `declareSkirt` states them as figures, with each quarter's negated waist for its unknown's lower bound, the hips' girth, each face's waist rise and the side corner's raise. The fitted lengths and unknown bounds name those figures. `internal/garment-skirt/skirtTop.ts#skirtTop` states each quarter's excess, side run, dart intake and depth, hem width and hem tilt, the run being the lesser of the inclination's lean and the excess. `internal/garment-skirt/skirtPoints.ts#skirtPoints` states the points, taking shares of those figures and of distances between points. Both forms of the waist, with and without a dart, are declared under a condition on the quarter's intake figure; `sewRuns` and `garmentLimits` only list seams and ranges. Constant factors and mirrored signs are the only arithmetic on literals.

`@automovie/core#AutoMovieCoreGarmentCompiler.cut` (garment compiler, `cutGarment`) computes the figures in `evaluateGarmentFigures`, keeps the elements whose conditions hold in `selectGarmentDeclaration`, fits the unknowns, places the points, folds the darts, checks the ranges and sews the cloth.
