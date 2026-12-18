# packages/archetypes/src/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.single

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.single

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.single #f76df8c Read the single signature and platform bed getter. -->

The bed catalogue declares `PRODUCERS.single` as a reference to `AutoMovieArchetypePlatformBed.create`. The getter calls nothing and binds no width. Platform bed parameters remain required for the caller to obtain `AutoMovieArchetype.IConstruction`. This lookup needs no model compiler operation.
