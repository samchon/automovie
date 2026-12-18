# packages/archetypes/src/sport/equipment/AutoMovieArchetypeRunnerSled.ts#AutoMovieArchetypeRunnerSled.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeRunnerSled.ts#AutoMovieArchetypeRunnerSled.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeRunnerSled.ts#AutoMovieArchetypeRunnerSled.create #66bcd08 Opened the function, createRunnerSledArchetype, declareRunnerSled, RUNNER_SLED_MODELS, RUNNER_SLED_UNITS and the archetype compile path. -->

A steel-runner sled is declared here by its archetype family: runners, curls, six knees, deck, steering bar, deck and rail sites and the model's mass. No coasting or steering motion is stated. The return type is `AutoMovieArchetype.IConstruction`.

The function passes its arguments to `packages/archetypes/src/internal/sport-implements/createRunnerSledArchetype.ts#createRunnerSledArchetype`. There, `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) picks one of the three makers' models and returns its figures, which `RUNNER_SLED_MODELS` holds as data.

`packages/archetypes/src/internal/sport-implements/declareRunnerSled.ts#declareRunnerSled` builds the declaration. Every value that changes with the chosen sled comes from `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler): the runner and deck run short of the nose, the knee height under the deck, the runners' drop below the deck and the two ends of the deck along the sled. What remains is the family's constants and their sums, and anchors that set knees at shares of each runner and join each curl to the steering bar.

`packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler) and wraps the model; the wrapper's constructor calls `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

All placements, strut lengths, site frames and mass properties are computed by the model compiler.
