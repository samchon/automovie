# packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.ox

## @evidence ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.ox

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.ox #0930878 Opened the member, the PRODUCERS table and the producer it binds, with every helper that producer reaches. -->

For ox, `PRODUCERS` hands out `packages/archetypes/src/animals/domestic/AutoMovieArchetypeOx.ts#AutoMovieArchetypeOx.create` unchanged, so the member's behaviour is that producer's.

It reaches `packages/archetypes/src/internal/quadruped-anatomy/createOxArchetype.ts#createOxArchetype`, whose own checks compare authored values and whether the yoke and pack fit. `AutoMovieCoreModelCompiler.draw` admits the working-ox reference; the body, head, lead and tack are then declarations, with their products and sums evaluated by `AutoMovieCoreModelCompiler.derive` and the model built by `AutoMovieCoreModelCompiler.compile`.
