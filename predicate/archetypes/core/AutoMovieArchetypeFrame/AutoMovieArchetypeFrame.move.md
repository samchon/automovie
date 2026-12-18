# packages/archetypes/src/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.move

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.move

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.move #dfb14cc Opened the function and its two Core calls. -->

A frame after a rigid motion of its space. The motion is a turn and a shift given by the caller, not a clocked movement.

It makes a transform of the given shift and turn with `@automovie/core#AutoMovieCoreTransform.of` and composes it with the frame through `@automovie/core#AutoMovieCoreTransform.compose`. Both computations are Core's.
