# packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.insectWings

## @evidence ../../../../../../packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.insectWings

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.insectWings #f7e992f Opened AutoMovieMotionInvertebrate.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for an insect's mirrored wing stroke. It declares a `wings` travel with full duty and the authored mode and joints.

It calls no function. Stroke angles over time are computed by the compiler, `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels` under `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
