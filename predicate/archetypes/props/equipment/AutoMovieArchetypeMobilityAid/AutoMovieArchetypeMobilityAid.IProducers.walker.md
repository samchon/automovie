# packages/archetypes/src/props/equipment/AutoMovieArchetypeMobilityAid.ts#AutoMovieArchetypeMobilityAid.IProducers.walker

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeMobilityAid.ts#AutoMovieArchetypeMobilityAid.IProducers.walker

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeMobilityAid.ts#AutoMovieArchetypeMobilityAid.IProducers.walker #286c02a Opened the member, the PRODUCERS getter behind it and AutoMovieArchetypeWalker.create. -->

The walker slot of `IProducers` is a function type only: parameters and seed in, a walking frame construction out. Reading `PRODUCERS.walker` hands back the reference `packages/archetypes/src/props/equipment/AutoMovieArchetypeWalker.ts#AutoMovieArchetypeWalker.create` without invoking it, so no dimension, law or geometry is evaluated here. Deferring the lookup to a getter is module wiring, and the walker family's own statement covers its compiler calls.
