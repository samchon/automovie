# packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.affordance

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.affordance

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.affordance #c2768d5 Opened the method, affordanceResult and both refusal helpers. -->

The throwing form of the contact lookup. It returns an `IAutoMovieAffordance` already placed by the model compiler.

It calls `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation`, which only unwraps or throws, around `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.affordanceResult`. That method calls `internal/model-assembly/archetypeAffordance.ts#archetypeAffordance`: a search of the posed affordances by id, and on a miss `model-assembly/refuseArchetypeAffordance.ts#refuseArchetypeAffordance`, which builds the finding.

Every frame and extent in the result was computed by the model compiler at compile or pose time.
