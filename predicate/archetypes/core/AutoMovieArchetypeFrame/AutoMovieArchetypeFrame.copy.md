# packages/archetypes/src/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.copy

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.copy

An independent duplicate of an `IAutoMovieTransform`.

It copies the translation, rotation and scale records and passes them to `@automovie/core#AutoMovieCoreTransform.of`, which assembles the frame. Components are carried over as they are; nothing is normalized or composed.
