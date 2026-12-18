# packages/archetypes/src/weapons/AutoMovieArchetypeStageStockBowProp.ts#AutoMovieArchetypeStageStockBowProp.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageStockBowProp.ts#AutoMovieArchetypeStageStockBowProp.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageStockBowProp.ts#AutoMovieArchetypeStageStockBowProp.create #50f9e3e Opened the function, createBowArchetype, declareCrossbow and AutoMovieArchetype.compile. -->

The stock-mounted silhouette of the bow prop, as a scene object with hand marks.

The method fixes kind `crossbow` over the caller's sizes and calls `packages/archetypes/src/internal/archery-geometry/createBowArchetype.ts#createBowArchetype`. Sizes are admitted by `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler). `declareCrossbow.ts#declareCrossbow` lists boxes, struts, joints, lines and sites; the two positions that move with the drawn brace, and each half bow's reach from the drawn length (through `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`), are laws given to `AutoMovieCoreModelCompiler.derive` (model compiler), and all other numbers are stored silhouette constants. `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` compiles it through `AutoMovieCoreModelCompiler.compile` (model compiler) and returns the construction with no motion.
