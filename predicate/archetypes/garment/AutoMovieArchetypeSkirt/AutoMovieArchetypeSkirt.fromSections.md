# packages/archetypes/src/garment/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.fromSections

## @evidence ../../../../packages/archetypes/src/garment/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.fromSections

<!-- @evidenceReview ../../../../packages/archetypes/src/garment/AutoMovieArchetypeSkirt.ts#AutoMovieArchetypeSkirt.fromSections #8323300 Opened fromSections, declareSkirtFromSections and its below helper, declareSkirt, skirtTop, skirtPoints, sewRuns, garmentLimits, AutoMovieCoreGarmentCompiler.cut, cutGarment, evaluateGarmentFigures and selectGarmentDeclaration. -->

A garment family: the same skirt as `draft`, sized by two sections of one wearer and a style.

`packages/archetypes/src/internal/garment-skirt/declareSkirtFromSections.ts#declareSkirtFromSections` returns an `IAutoMovieGarmentDeclaration` and evaluates nothing from the sections or the style. It states, as formulas:

- the hip's drop and each controlling section's drop, the difference of two centre heights (`#below`);
- each quarter's waist, its arc plus its ease, and its hip, the widest of the eased hip and the eased sections;
- per controlling section, the eased arc of each quarter, their sum for each panel, and the figure that stays above zero while the section lies between the waist and the hip.

The width limits are declared under a condition on that last figure, and every limit on a computed value names its figure. It then calls `internal/garment-skirt/declareSkirt.ts#declareSkirt`, which builds the two panels, their unknowns, darts, seams and limits with the figures of `internal/garment-skirt/skirtTop.ts#skirtTop` and the points of `internal/garment-skirt/skirtPoints.ts#skirtPoints`; `sewRuns` and `garmentLimits` only list seams and ranges.

`@automovie/core#AutoMovieCoreGarmentCompiler.cut` (garment compiler, `cutGarment`) computes the figures, keeps the elements whose conditions hold, fits, places, checks and sews.
