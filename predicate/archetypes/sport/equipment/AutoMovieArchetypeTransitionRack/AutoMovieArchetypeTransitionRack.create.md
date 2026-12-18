# packages/archetypes/src/sport/equipment/AutoMovieArchetypeTransitionRack.ts#AutoMovieArchetypeTransitionRack.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeTransitionRack.ts#AutoMovieArchetypeTransitionRack.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeTransitionRack.ts#AutoMovieArchetypeTransitionRack.create #133bcea Opened the function, createTransitionRackArchetype, declareTransitionRack, TRANSITION_RACK_BANDS and the archetype compile path. -->

One bay of a transition rack is declared by this archetype family: a level bar, four capped legs, the `bar` surface where a saddle rests and the steel mass. The function returns `AutoMovieArchetype.IConstruction` and states nothing that moves.

It forwards to `packages/archetypes/src/internal/sport-implements/createTransitionRackArchetype.ts#createTransitionRackArchetype`. That calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) for the bay length, bar height and mass in the family's staged bands, then `packages/archetypes/src/internal/sport-implements/declareTransitionRack.ts#declareTransitionRack`, then `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`.

In the declaration the bar's axis height, the downward direction of the legs and the two bar ends follow the drawn height and length, and `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) computes each. Where a leg meets the floor is a `cast` anchor that stops on a plane one bar radius up; the compiler finds that point.

`AutoMovieArchetype.compile` calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler) and builds the archetype with `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.
