# packages/archetypes/src/sport/field/AutoMovieArchetypeWaterPoloGoal.ts#AutoMovieArchetypeWaterPoloGoal.create

## @evidence ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeWaterPoloGoal.ts#AutoMovieArchetypeWaterPoloGoal.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeWaterPoloGoal.ts#AutoMovieArchetypeWaterPoloGoal.create #b25842b Opened the function, createWaterPoloGoalArchetype, declareWaterPoloGoal, WATER_POLO_GOAL_BANDS, WATER_POLO_GOAL_UNITS, WATER_POLO_GOAL_FRAME, WATER_POLO_GOAL_NET, AutoMovieArchetypeBand, createArchetypeBand and the archetype compile path. -->

A floating water polo goal is declared as two posts and a crossbar between two floats, stay rods, a cord net whose repeated cords close the pocket, the `mouth` aperture and a mass. It states no floating or netting motion, and returns `AutoMovieArchetype.IConstruction`.

`create` only calls `packages/archetypes/src/internal/field-and-court/createWaterPoloGoalArchetype.ts#createWaterPoloGoalArchetype`. Followed to the end:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) takes the federation's fixed opening, bar, pocket depth and mass from `WATER_POLO_GOAL_BANDS` in `WATER_POLO_GOAL_UNITS`, recorded through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`.
- `packages/archetypes/src/internal/field-and-court/declareWaterPoloGoal.ts#declareWaterPoloGoal` builds the declaration. The post stations, stay height, half mouth, crossbar span, float length, float setback and the frame's and net's rear follow the drawn figures as laws read by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler). The net is stated as one cord per direction with `repeats` and spread anchors, so the compiler lays out the copies. Cord sizes, float section and counts are constants.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` hands it to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler); `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody` build the instance.

Placing every cord copy, the post and float seats and the inertia are the model compiler's work.
