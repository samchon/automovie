# packages/archetypes/src/weapons/AutoMovieArchetypePracticeBaton.ts#AutoMovieArchetypePracticeBaton.create

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypePracticeBaton.ts#AutoMovieArchetypePracticeBaton.create

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypePracticeBaton.ts#AutoMovieArchetypePracticeBaton.create #68254b0 Opened the function, createPracticeBatonArchetype, declarePracticeBaton and AutoMovieArchetype.compile. -->

An inert straight staging rod standing on one end, with a hand mark and a side mark.

The one call is `packages/archetypes/src/internal/stage-prop-geometry/createPracticeBatonArchetype.ts#createPracticeBatonArchetype`. There `@automovie/core#AutoMovieCoreModelCompiler.draw` (model compiler) takes a stored profile's length and admits the free sizes. `declarePracticeBaton.ts#declarePracticeBaton` lists one cylinder, its radius half the drawn diameter as a law that `internal/model-assembly/sumArchetypeTerms.ts#sumArchetypeTerms` hands to `AutoMovieCoreModelCompiler.derive` (model compiler), and two sites at constant offsets from its ends. `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` has `AutoMovieCoreModelCompiler.compile` (model compiler) place them and returns `AutoMovieArchetype.IConstruction`.
