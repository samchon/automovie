# packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.insectTripod

## @evidence ../../../../../../packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.insectTripod

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.insectTripod #2985bcd Opened AutoMovieMotionInvertebrate.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for an insect's alternating tripod. It passes the three pairs to the shared half-stride alternation.

It calls the file's private `alternate`, which declares a `stride` travel with half duty, lag and opposition. Footfalls are computed by the compiler in `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`, under `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
