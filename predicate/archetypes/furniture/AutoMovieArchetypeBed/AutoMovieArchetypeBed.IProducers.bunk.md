# packages/archetypes/src/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.bunk

## @evidence ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.bunk

<!-- @evidenceReview ../../../../packages/archetypes/src/furniture/AutoMovieArchetypeBed.ts#AutoMovieArchetypeBed.IProducers.bunk #02b3edb Inspected the bunk member and the getter for the two-level bed. -->

The bed family assigns `AutoMovieArchetypeBunkBed.create` to the bunk selector by returning its reference from the getter. This `IProducers["bunk"]` lookup has no callees and requires no model compiler work for either mattress level.
