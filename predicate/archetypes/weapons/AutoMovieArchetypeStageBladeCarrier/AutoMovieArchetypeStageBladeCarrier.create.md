# packages/archetypes/src/weapons/AutoMovieArchetypeStageBladeCarrier.ts#AutoMovieArchetypeStageBladeCarrier.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageBladeCarrier.ts#AutoMovieArchetypeStageBladeCarrier.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageBladeCarrier.ts#AutoMovieArchetypeStageBladeCarrier.create #e5a2fbe Opened the function, createStageBladeCarrierArchetype, declareBladeCarrier and AutoMovieArchetype.compile. -->

An upright two-part carrier silhouette with a top opening and a wearer-facing hook.

It forwards to `packages/archetypes/src/internal/costume-fittings/createStageBladeCarrierArchetype.ts#createStageBladeCarrierArchetype`. Kind, profile and sizes are resolved by `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler). `internal/costume-fittings/declareBladeCarrier.ts#declareBladeCarrier` writes the lower box's height and the top box's widened section as laws for `AutoMovieCoreModelCompiler.derive` (model compiler), and states the boxes, connections and sites. `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` calls `AutoMovieCoreModelCompiler.compile` (model compiler), and no motion is declared.
