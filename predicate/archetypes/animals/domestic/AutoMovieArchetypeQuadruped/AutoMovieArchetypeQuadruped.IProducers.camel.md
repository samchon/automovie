# packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.camel

## @evidence ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.camel

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.camel #8dbf091 Opened the member, the PRODUCERS table and the producer it binds, with every helper that producer reaches. -->

For camel, `PRODUCERS` hands out `packages/archetypes/src/animals/wildlife/AutoMovieArchetypeCamel.ts#AutoMovieArchetypeCamel.create` unchanged, so the member's behaviour is that producer's.

It reaches `packages/archetypes/src/internal/quadruped-anatomy/createCamel.ts#createCamel`, whose own checks compare authored values and whether the pack fits. `AutoMovieCoreModelCompiler.draw` selects the dromedary cohort; the body, hump, lead and pack are then declarations, with their products and sums evaluated by `AutoMovieCoreModelCompiler.derive` and the model built by `AutoMovieCoreModelCompiler.compile`.
