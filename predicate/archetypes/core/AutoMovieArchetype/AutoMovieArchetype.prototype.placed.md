# packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.placed

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.placed

A contact's world frame for a placed model. It returns an `IAutoMovieTransform`.

It reads the contact with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.affordance`, which finds or refuses the id, and calls `@automovie/core#AutoMovieCoreTransform.compose` with the caller's placement and the contact's frame. The composition belongs to Core's transform service; the method contains no arithmetic of its own.
