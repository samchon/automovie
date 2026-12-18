# packages/archetypes/src/garment/AutoMovieArchetypeUnderwear.ts#AutoMovieArchetypeUnderwear.preparePose

## @evidence ../../../../packages/archetypes/src/garment/AutoMovieArchetypeUnderwear.ts#AutoMovieArchetypeUnderwear.preparePose

<!-- @evidenceReview ../../../../packages/archetypes/src/garment/AutoMovieArchetypeUnderwear.ts#AutoMovieArchetypeUnderwear.preparePose #289d415 Opened preparePose, declareUnderwear, declareBra, declareBriefs, declareBoxerBriefs, briefsFigures, briefsPoints, share, sewMirrored, sewRuns, garmentLimits, AutoMovieCoreGarmentCompiler.layer and layerGarments. -->

A garment family: it declares the chosen bra, briefs or boxer briefs and hands them to the garment compiler to wear.

It calls two functions. `packages/archetypes/src/internal/underwear/declareUnderwear.ts#declareUnderwear` returns an `IAutoMovieGarmentStretchSet`: one layer for each garment that is not `none`, the lower one first, with its colour, its support and the fixed coverage regions. It calls one of three declaration builders, each returning an `IAutoMovieGarmentDeclaration`:

- `internal/underwear/declareBra.ts#declareBra` states the levels and widths as figures, points and placements that take shares of them and of distances between points, and limits read from measures or figures.
- `internal/underwear/declareBriefs.ts#declareBriefs` states its figures with `internal/underwear/briefsPoints.ts#briefsFigures` and its construction points with `briefsPoints`, which takes shares of them and of measured distances between points.
- `internal/underwear/declareBoxerBriefs.ts#declareBoxerBriefs` states the shared girths and depths as figures; its points, placements, unknown ranges and fitted lengths name them.

`internal/underwear/share.ts#share`, `internal/underwear/sewMirrored.ts#sewMirrored`, `internal/garment-pattern/sewRuns.ts#sewRuns` and `internal/garment-pattern/garmentLimits.ts#garmentLimits` only list terms, seams and ranges. Constant factors and mirrored signs are the only arithmetic outside the declared formulas.

`@automovie/core#AutoMovieCoreGarmentCompiler.layer` (garment compiler, `layerGarments`) computes the figures, cuts each declaration, wears the layers from the inside out, binds them to the skin and measures the coverage of a posed skin.
