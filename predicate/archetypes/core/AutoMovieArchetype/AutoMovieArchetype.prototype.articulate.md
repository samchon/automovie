# packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.articulate

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.articulate

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.articulate #ff8f3ce Opened the method, the constructor and the two helpers it reaches. -->

A new archetype at stated travels. It returns an `IAutoMovieResult` holding an `AutoMovieArchetype`.

It asks the shared reader, made by `@automovie/core#AutoMovieCoreCompiledModel.prepare`, for `pose(state)`: the model compiler checks the travels, applies couplings and moves parts, lines and contacts. On success it calls `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.constructor` with that reader, that pose and a copy of the input record; the constructor keeps them and builds the body record with `internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`. On refusal it returns the compiler's findings with this instance as the value.

The method decides no travel and moves no geometry.
