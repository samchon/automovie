# packages/archetypes/src/props/household/AutoMovieArchetypeChopsticks.ts#AutoMovieArchetypeChopsticks.create

## @evidence ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeChopsticks.ts#AutoMovieArchetypeChopsticks.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/household/AutoMovieArchetypeChopsticks.ts#AutoMovieArchetypeChopsticks.create #9a333fa Opened the public file, createChopsticksArchetype with its constants, readArchetypeOperation and the archetype compile path. -->

`create` is an archetype of one pair of chopsticks. It declares both sticks, the upper stick's `pinch` hinge, the `grip` and `tips` sites, mass and wood. It states no motion and returns the built `AutoMovieArchetype`.

It calls `packages/archetypes/src/internal/handheld-accessories/createChopsticksArchetype.ts#createChopsticksArchetype`, which calls:

- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `AutoMovieCoreModelCompiler.compile` (model compiler). The constructed archetype prepares a reader with `AutoMovieCoreCompiledModel.prepare` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
- `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation`, which unwraps the admitted result.

The fulcrum, tip and pivot places are arithmetic on the fixed recipe constants only. The anchors' turns, the meshes and the mass properties are computed by the model compiler.
