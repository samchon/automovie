# packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.spiderTetrapod

## @evidence ../../../../../../packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.spiderTetrapod

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.spiderTetrapod #08a68f5 Opened AutoMovieMotionInvertebrate.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for a spider's alternating tetrapod over eight legs. Its four authored pairs share the half-stride alternation.

It calls `alternate`, the private declaration builder of the same file. The compiler times every foot in `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`, called by `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
