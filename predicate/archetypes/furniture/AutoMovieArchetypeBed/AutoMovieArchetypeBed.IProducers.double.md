# packages/archetypes/src/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.double

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.double

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.double #563800a Checked the double member and its getter in PRODUCERS. -->

The family getter for `double` exposes `AutoMovieArchetypePlatformBed.create` unchanged. Its `IProducers["double"]` signature leaves the kind in the required platform parameters. No helper runs or requests model compilation when the caller reads this entry.
