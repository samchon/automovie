# packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.sweep

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.sweep

A reader that finds what stops one joint's run.

It calls `@automovie/core#AutoMovieCoreCompiledModel.prepareSweep` with the rest model, the joint id and the shared reader, and returns what that gives. Collision search and first contact belong to the model compiler; nothing is tested for overlap here.
