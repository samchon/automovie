# packages/archetypes/src/core/AutoMovieArchetypeRestitution.ts#AutoMovieArchetypeRestitution.measurement

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetypeRestitution.ts#AutoMovieArchetypeRestitution.measurement

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetypeRestitution.ts#AutoMovieArchetypeRestitution.measurement #9ef02c1 Opened the function; it forwards to Core's material table. -->

A lookup of a published restitution test, returning the record or null.

It calls `@automovie/core#AutoMovieCoreModelMaterial.restitution` with the two materials and the approach speed. The table and the exact match are the model compiler's; no coefficient is scaled to another speed.
