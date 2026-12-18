# packages/archetypes/src/props/equipment/AutoMovieArchetypePlayingCard.ts#AutoMovieArchetypePlayingCard.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypePlayingCard.ts#AutoMovieArchetypePlayingCard.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypePlayingCard.ts#AutoMovieArchetypePlayingCard.create #9931c16 Opened the function, createPlayingCardArchetype, PLAYING_CARD, declareTabletopSites, readArchetypeOperation and AutoMovieArchetype.compile. -->

A playing card family. The declaration is one paper slab resting face down, a fingertip pinch, `base` and `top` sockets and a mass; the result is the compiled `AutoMovieArchetype`. Dealing belongs elsewhere.

It forwards to `packages/archetypes/src/internal/handheld-accessories/createPlayingCardArchetype.ts#createPlayingCardArchetype`, which reads `handheld-accessories/PLAYING_CARD.ts#PLAYING_CARD` (the fixed size in inches written as metres), takes `handheld-accessories/declareTabletopSites.ts#declareTabletopSites` for the contacts, compiles through `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` and so `@automovie/core#AutoMovieCoreModelCompiler.compile` (model compiler), and unwraps with `seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation`. The function itself computes nothing; the unit conversion in the constant table is between literals. The model compiler makes the mesh, site frames and mass properties.

Making the card's archetype object adds only a reader from `AutoMovieCoreCompiledModel.prepare`, its resting pose (model compiler) and a body copied out of the compiled figures by `createArchetypeBody`.
