# packages/archetypes/src/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.locker

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.locker

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.locker #7590744 Read the locker property type and the return of its getter. -->

The storage selector `locker` points to `AutoMovieArchetypeHingedCabinet.create`. The `IProducers["locker"]` accessor leaves the cabinet parameters to the caller. It makes no calls and requests no model compiler calculations.
