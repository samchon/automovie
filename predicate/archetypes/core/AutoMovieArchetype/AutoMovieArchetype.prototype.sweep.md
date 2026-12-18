# packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.sweep

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.sweep

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.sweep #ec0f7aa Opened the method; it forwards to Core. -->

A reader that finds what stops one joint's run.

It calls `@automovie/core#AutoMovieCoreCompiledModel.prepareSweep` with the rest model, the joint id and the shared reader, and returns what that gives. Collision search and first contact belong to the model compiler; nothing is tested for overlap here.
