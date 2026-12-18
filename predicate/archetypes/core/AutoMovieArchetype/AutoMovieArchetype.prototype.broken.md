# packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.broken

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.broken

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.broken #afbd6f5 Opened breakArchetypeModel and its piece wrapper. -->

What a hit leaves of the model: an admission of the remainder and fragments, or null.

It calls `packages/archetypes/src/internal/physical-properties/breakArchetypeModel.ts#breakArchetypeModel`. That helper calls `@automovie/core#AutoMovieCoreCompiledModel.split`: the model compiler judges the threshold, forms the pieces, their mass data and the one velocity and angular velocity. The helper then wraps the remainder and each fragment in `AutoMovieArchetype` through `core/AutoMovieArchetype.ts#AutoMovieArchetype.constructor` and copies ids and velocities across. It computes no energy, mass or motion.
