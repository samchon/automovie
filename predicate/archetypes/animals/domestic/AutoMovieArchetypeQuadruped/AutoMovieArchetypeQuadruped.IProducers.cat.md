# packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.cat

## @evidence ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.cat

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.cat #9598bb6 Opened the member, the PRODUCERS table and the producer it binds, with every helper that producer reaches. -->

The cat member of the family producer table is implemented by `packages/archetypes/src/animals/domestic/AutoMovieArchetypeCat.ts#AutoMovieArchetypeCat.create`, which `PRODUCERS` binds as it stands, with no code of its own around it.

That function forwards to `packages/archetypes/src/internal/quadruped-anatomy/createCatArchetype.ts#createCatArchetype`. It admits the authored mass, takes the reference cat's figures through `AutoMovieCoreModelCompiler.draw` and declares the body from the sourced profile. Proportions, sums and products are laws for `AutoMovieCoreModelCompiler.derive`, dependent places are anchors and casts, and `AutoMovieCoreModelCompiler.compile` builds the model.
