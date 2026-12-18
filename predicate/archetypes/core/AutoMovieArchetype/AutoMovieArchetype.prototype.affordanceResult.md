# packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.affordanceResult

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.affordanceResult

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.affordanceResult #443151e Opened the method, archetypeAffordance and the refusal chain. -->

The recoverable contact lookup by an authored id. It returns an admission of `IAutoMovieAffordance`.

The whole body is one call to `packages/archetypes/src/internal/model-assembly/archetypeAffordance.ts#archetypeAffordance`, which finds the entry whose `id` equals the argument among the affordances the model compiler posed. A miss goes to `model-assembly/refuseArchetypeAffordance.ts#refuseArchetypeAffordance`, then `seeded-parameters/refuseArchetypeOperation.ts#refuseArchetypeOperation`, `createArchetypeError`, `describeArchetypeFeasibility` and `refusedArchetypeConstruction`, which format the list of declared ids. Nothing is measured or derived.
