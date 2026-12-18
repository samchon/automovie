# packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.moment

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.moment

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.moment #d821022 Opened the method; it forwards to Core. -->

Inertia about a given line at rest, as an admission of a number.

It passes the held rest model, the point and the direction to `@automovie/core#AutoMovieCoreCompiledModel.moment`. The model compiler normalizes the direction, moves the inertia tensor to the line and refuses a visual-only model or an invalid line. Archetypes contributes no term.
