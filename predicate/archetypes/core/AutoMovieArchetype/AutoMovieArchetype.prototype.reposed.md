# packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.reposed

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.reposed

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.reposed #5383399 Opened the method, the constructor and createArchetypeBody. -->

The same archetype with other rest parts. It returns an `AutoMovieArchetype`.

It calls the reader's `carry(parts, frames)` from `@automovie/core#AutoMovieCoreCompiledModel.prepare`: the model compiler lays the lines again and moves contacts and held grips with their parts. It spreads that result, keeps the rest mass properties and calls `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.constructor`, which prepares a reader, reads the rest pose through `readArchetypeOperation` and copies the body with `createArchetypeBody`. The method itself only merges two records.
