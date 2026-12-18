# packages/archetypes/src/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.upright

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.upright

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.upright #3c20678 Opened the function and its two Core calls. -->

An unturned contact frame at a point.

It copies the point and takes the rotation of `@automovie/core#AutoMovieCoreTransform.identity`, then builds the frame with `@automovie/core#AutoMovieCoreTransform.of`, whose scale defaults to one. Declaring where a frame stands is all it does.
