# packages/archetypes/src/weapons/AutoMovieArchetypeStageHandBowProp.ts#AutoMovieArchetypeStageHandBowProp.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageHandBowProp.ts#AutoMovieArchetypeStageHandBowProp.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeStageHandBowProp.ts#AutoMovieArchetypeStageHandBowProp.create #13142be Opened the function, createBowArchetype, declareHandBow and AutoMovieArchetype.compile. -->

The hand-held subset of the bow prop: it accepts the three upright profiles and returns their construction.

Its body is one call of `packages/archetypes/src/internal/archery-geometry/createBowArchetype.ts#createBowArchetype`. The profile, catalogue entry and overrides are settled by `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler). `declareHandBow.ts#declareHandBow` states the grip, limbs, nocking point, slider and hinges and hands every value that depends on the drawn sizes to `AutoMovieCoreModelCompiler.derive` (model compiler), the limb radius and half-length through `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms`. `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` and `AutoMovieCoreModelCompiler.compile` (model compiler) turn that into geometry, including each limb's follow rule.
