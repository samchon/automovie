# packages/archetypes/src/gym/AutoMovieArchetypeTightrope.ts#AutoMovieArchetypeTightrope.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeTightrope.ts#AutoMovieArchetypeTightrope.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeTightrope.ts#AutoMovieArchetypeTightrope.create #b8c21c2 Opened create, createTightrope and declareTightrope. -->

A family function for a level wire between two posts, with a bar site that names the wire and a mass. It states no sag and no motion.

The whole body is `packages/archetypes/src/internal/balance-apparatus/createTightrope.ts#createTightrope`: `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` chooses height, span, thickness and mass, `packages/archetypes/src/internal/balance-apparatus/declareTightrope.ts#declareTightrope` declares, and `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` compiles.

The wire's ends, the posts' stations outside them and the posts' tops above the wire are `AutoMovieCoreModelCompiler.derive` laws over the drawn span and height.
