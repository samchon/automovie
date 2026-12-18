# packages/archetypes/src/gym/AutoMovieArchetypeRhythmicBall.ts#AutoMovieArchetypeRhythmicBall.create

## @evidence ../../../../packages/archetypes/src/gym/AutoMovieArchetypeRhythmicBall.ts#AutoMovieArchetypeRhythmicBall.create

<!-- @evidenceReview ../../../../packages/archetypes/src/gym/AutoMovieArchetypeRhythmicBall.ts#AutoMovieArchetypeRhythmicBall.create #b6bd7d6 Opened the function, createRhythmicBallArchetype, declareRhythmicBall, RHYTHMIC_BALL_BANDS, RHYTHMIC_BALL_UNITS and the archetype compile path. -->

`create` is an archetype family. It declares a rhythmic gymnastics ball: one rubber sphere resting on the floor, the `grip` through its centre, the `palm` contact at its lower pole and the mass. It states no motion and returns `AutoMovieArchetype.IConstruction`.

It hands `params` and `seed` to `packages/archetypes/src/internal/training-apparatus/createRhythmicBallArchetype.ts#createRhythmicBallArchetype`, which calls:

- `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` (model compiler), which draws diameter and mass from `RHYTHMIC_BALL_BANDS` in the units of `RHYTHMIC_BALL_UNITS`.
- `packages/archetypes/src/internal/training-apparatus/declareRhythmicBall.ts#declareRhythmicBall`, which calls `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.derive` (model compiler) for the sphere's radius from the drawn diameter. The grip's aperture is the diameter itself.
- `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, which hands the declaration to `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.compile` (model compiler). The archetype it constructs prepares a reader with `AutoMovieCoreCompiledModel.prepare`, unwraps the rest pose with `packages/archetypes/src/internal/seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation` and copies the body records with `packages/archetypes/src/internal/model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The mesh, the sphere's placement on the floor, the mass properties and both site frames are computed by the model compiler.
