# packages/archetypes/src/sport/field/AutoMovieArchetypeFieldGoal.ts#AutoMovieArchetypeFieldGoal.create

## @evidence ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeFieldGoal.ts#AutoMovieArchetypeFieldGoal.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeFieldGoal.ts#AutoMovieArchetypeFieldGoal.create #ff84622 Opened the function, createFieldGoalArchetype, drawGoal, refuseArchetypeVariant, declareFieldGoal, GOAL_BANDS, GOAL_BUILD_UNITS, GOAL_BUILD_NAMES, FIELD_GOAL_KINDS, AutoMovieArchetypeBand, createArchetypeBand and the archetype compile path. -->

One family declares the five rectangular goals: two posts and a crossbar, round struts for ice hockey and lacrosse and square bars otherwise, with grips on the three pieces, the mouth aperture and a mass. No motion is stated. The return type is `AutoMovieArchetype.IConstruction`.

`create` only calls `packages/archetypes/src/internal/field-and-court/createFieldGoalArchetype.ts#createFieldGoalArchetype`. Followed to the end:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler) draws width, height, bar and mass from that sport's row of `GOAL_BANDS`, on the request `packages/archetypes/src/internal/field-and-court/drawGoal.ts#drawGoal` states with every goal kind's bands; the producer picks football by default and refuses a kind that is not a field goal through `packages/archetypes/src/internal/seeded-parameters/refuseArchetypeVariant.ts#refuseArchetypeVariant`. The rows are the rules' figures recorded through `packages/archetypes/src/internal/seeded-parameters/createArchetypeBand.ts#createArchetypeBand`.
- `packages/archetypes/src/internal/field-and-court/declareFieldGoal.ts#declareFieldGoal` builds the declaration. Where each post and the crossbar stand, the post's height with its cap, the crossbar's full span and the post grip's middle are laws read by `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler), as is the strut radius from the drawn section.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` gives the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler), and the instance is prepared by `AutoMovieCoreCompiledModel.prepare`, `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

Joining the crossbar's ends to the post tops, the sites' frames and the inertia are model compiler results.
