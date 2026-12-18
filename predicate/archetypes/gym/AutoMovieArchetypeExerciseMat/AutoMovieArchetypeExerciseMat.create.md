# packages/archetypes/src/gym/AutoMovieArchetypeExerciseMat.ts#AutoMovieArchetypeExerciseMat.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeExerciseMat.ts#AutoMovieArchetypeExerciseMat.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeExerciseMat.ts#AutoMovieArchetypeExerciseMat.create #3e5947b Opened the function, createExerciseMat, declareExerciseMat, EXERCISE_MAT_BANDS, EXERCISE_MAT_SIZES, EXERCISE_MAT_UNITS and the archetype compile path. -->

`create` is an archetype family. It declares an exercise mat lying flat: one foam slab, the `surface` on its top and its mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/training-apparatus/createExerciseMat.ts#createExerciseMat`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which takes the yoga or gym bands from `EXERCISE_MAT_BANDS`, a yoga size's figures from `EXERCISE_MAT_SIZES`, and draws in the units of `EXERCISE_MAT_UNITS`.
- `packages/archetypes/src/internal/training-apparatus/declareExerciseMat.ts#declareExerciseMat`, which builds the declaration and calls no function. It only picks the name and color from the chosen kind and size.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The mesh, the mat's placement on the floor, the mass properties and the surface frame are computed by the model compiler.
