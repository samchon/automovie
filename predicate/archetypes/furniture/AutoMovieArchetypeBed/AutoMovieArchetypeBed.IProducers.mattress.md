# packages/archetypes/src/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.mattress

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.mattress

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.mattress #9d90498 Read the mattress factory type and its implementation in the bed table. -->

The bed family maps `mattress` directly to `AutoMovieArchetypeMattress.create`. Reading `IProducers["mattress"]` takes no seed and calls no function. Selection of a mattress size and model compilation lie outside the getter.
