# packages/motions/src/primitives/entity/aquatic/AutoMovieMotionWave.ts#AutoMovieMotionWave.ocean

## @evidence ../../../../../../packages/motions/src/primitives/entity/aquatic/AutoMovieMotionWave.ts#AutoMovieMotionWave.ocean

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/aquatic/AutoMovieMotionWave.ts#AutoMovieMotionWave.ocean #c100dfa Opened AutoMovieMotionWave.ts and prepareMovements.ts. -->

Motion primitive for deep-water waves. It returns an `IAutoMovieMotionMovementSurface` whose displacement is the authored Gerstner components or seeded sea, untouched.

It calls nothing. Wave heights at each point and time belong to the Motion compiler; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `surface` case yet.
