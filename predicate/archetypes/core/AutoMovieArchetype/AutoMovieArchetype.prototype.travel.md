# packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.travel

## @evidence ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.travel

<!-- @evidenceReview ../../../../packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.prototype.travel #2adfaf3 Opened the method and every function down to the refusal record. -->

A read of one articulation's travel from the pose the model compiler already solved. It returns an admission of a number.

It calls `packages/archetypes/src/internal/articulated-placement/readModelArticulationTravel.ts#readModelArticulationTravel`, which looks the id up in the pose's `travels` map. That map, followers included, comes from the model compiler's reader. For an unknown id it calls `packages/archetypes/src/internal/seeded-parameters/refuseArchetypeOperation.ts#refuseArchetypeOperation`, which builds a refusal listing the map's keys through `seeded-parameters/createArchetypeError.ts#createArchetypeError`, `describeArchetypeFeasibility.ts#describeArchetypeFeasibility` and `refusedArchetypeConstruction.ts#refusedArchetypeConstruction`. Those only assemble and join text fields.

No travel, coupling or limit is evaluated here.
