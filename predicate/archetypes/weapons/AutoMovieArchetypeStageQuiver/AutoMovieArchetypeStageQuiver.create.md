# packages/archetypes/src/weapons/AutoMovieArchetypeStageQuiver.ts#AutoMovieArchetypeStageQuiver.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageQuiver.ts#AutoMovieArchetypeStageQuiver.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageQuiver.ts#AutoMovieArchetypeStageQuiver.create #4ca57cf Opened the function, createStageQuiverArchetype, declareQuiver and AutoMovieArchetype.compile. -->

An upright tube carrier with numbered display places at its top and two hooks.

The method forwards to `packages/archetypes/src/internal/stage-prop-geometry/createStageQuiverArchetype.ts#createStageQuiverArchetype`. It supplies the stored count when none is given and lets `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) admit every size. `internal/costume-fittings/declareQuiver.ts#declareQuiver` takes the radius, half the drawn diameter, from `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`, whose law `AutoMovieCoreModelCompiler.derive` (model compiler) evaluates, and states one cylinder of that radius and one site per counted place with a spread rule. The spread positions, the anchors and mass properties are computed by `AutoMovieCoreModelCompiler.compile` (model compiler), reached through `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.
