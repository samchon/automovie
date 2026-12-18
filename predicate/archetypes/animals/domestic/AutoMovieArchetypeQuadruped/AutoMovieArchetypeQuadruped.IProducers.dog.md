# packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.dog

## @evidence ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.dog

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.IProducers.dog #76f37f2 Opened the member, the PRODUCERS table and the producer it binds, with every helper that producer reaches. -->

The table's dog entry is `packages/archetypes/src/animals/domestic/AutoMovieArchetypeDog.ts#AutoMovieArchetypeDog.create` itself: `PRODUCERS` adds no wrapper, default or conversion.

Behind it, `packages/archetypes/src/internal/quadruped-anatomy/createDogArchetype.ts#createDogArchetype` refuses impossible mass and collar sizes, lets `AutoMovieCoreModelCompiler.draw` choose a Husky cohort, and declares that cohort's body, ears and optional collar and lead. The neck length, proportions and placements are stated as `AutoMovieCoreModelCompiler.derive` laws and model anchors, and `AutoMovieCoreModelCompiler.compile` resolves them into the model.
