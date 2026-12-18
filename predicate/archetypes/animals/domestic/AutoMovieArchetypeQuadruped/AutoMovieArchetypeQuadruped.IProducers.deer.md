# packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.deer

## @evidence ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.deer

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.deer #a5852ef Opened the member, the PRODUCERS table and the producer it binds, with every helper that producer reaches. -->

For deer, `PRODUCERS` hands out `packages/archetypes/src/animals/wildlife/AutoMovieArchetypeDeer.ts#AutoMovieArchetypeDeer.create` unchanged, so the member's behaviour is that producer's.

It reaches `packages/archetypes/src/internal/quadruped-anatomy/createDeerArchetype.ts#createDeerArchetype`, whose own checks compare authored values and pair a lead with a mass and antlers with the male. `AutoMovieCoreModelCompiler.draw` selects the Boso sika cohort; the body, antlers and lead are then declarations, with their products and sums evaluated by `AutoMovieCoreModelCompiler.derive` and the model built by `AutoMovieCoreModelCompiler.compile`.
