# packages/archetypes/src/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.facing

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.facing

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetypeFrame.ts#AutoMovieArchetypeFrame.facing #438de65 Opened the function; it forwards to Core. -->

A contact frame from an origin, a normal and an optional line direction.

The three arguments go straight to `@automovie/core#AutoMovieCoreTransform.facing`. Normalizing, choosing a perpendicular, building the quaternion and refusing parallel directions all happen there.
