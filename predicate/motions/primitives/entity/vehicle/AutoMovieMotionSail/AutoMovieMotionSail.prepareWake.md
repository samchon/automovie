# packages/motions/src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.prepareWake

## @evidence ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.prepareWake

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/vehicle/AutoMovieMotionSail.ts#AutoMovieMotionSail.prepareWake #29c4bd6 Opened AutoMovieMotionSail.ts and prepareMovements.ts. -->

Motion primitive for the wake of a boat at constant speed. It returns an `IAutoMovieMotionMovementSurface` with a `wake` displacement of the hull speed and crest.

It calls nothing and prepares nothing despite its name. The wake pattern is compiler work; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `surface` case yet.
