# packages/archetypes/src/gym/AutoMovieArchetypeExerciseBike.ts#AutoMovieArchetypeExerciseBike.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeExerciseBike.ts#AutoMovieArchetypeExerciseBike.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeExerciseBike.ts#AutoMovieArchetypeExerciseBike.create #80d276e Opened the function, createExerciseBikeArchetype, declareExerciseBike, EXERCISE_BIKE_BANDS, EXERCISE_BIKE_UNITS, the bike's constants and the archetype compile path. -->

`create` is an archetype family. It declares an indoor cycle: base, posts, down tube, saddle, handlebar, two cranks and pedals, the crank and pedal joints, the saddle and grip sites and the mass. Joints state how parts may turn, not a motion. It returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/training-apparatus/createExerciseBikeArchetype.ts#createExerciseBikeArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws saddle and handlebar heights, widths, crank length and mass from `EXERCISE_BIKE_BANDS` in the units of `EXERCISE_BIKE_UNITS`.
- `packages/archetypes/src/internal/training-apparatus/declareExerciseBike.ts#declareExerciseBike`, which calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) for the handlebar's two ends and the crank arms' ends a crank length above and below the bracket. The remaining arithmetic halves or turns constants.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The posts reaching the saddle and handlebar, the pedals on the cranks, the joint frames, the meshes, the mass properties and the site frames are computed by the model compiler.
