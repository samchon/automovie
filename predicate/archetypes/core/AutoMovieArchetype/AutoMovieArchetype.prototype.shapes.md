# packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.shapes

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.shapes

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.shapes #73943fd Opened the method; it returns the pose's colliders. -->

The colliders at the current state, as `IAutoMoviePhysicalShape[]`.

Its only call is `shapes()` on the pose that the model compiler's reader produced. The compiler derives each solid from the declared parts and the pose. The method builds, filters and transforms nothing.
