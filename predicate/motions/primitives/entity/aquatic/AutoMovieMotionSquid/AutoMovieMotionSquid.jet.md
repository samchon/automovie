# packages/motions/src/primitives/entity/aquatic/AutoMovieMotionSquid.ts#AutoMovieMotionSquid.jet

## @evidence ../../../../../../packages/motions/src/primitives/entity/aquatic/AutoMovieMotionSquid.ts#AutoMovieMotionSquid.jet

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/aquatic/AutoMovieMotionSquid.ts#AutoMovieMotionSquid.jet #f2bf087 Opened AutoMovieMotionSquid.ts, prepareEntityMovement.ts and prepareMovementCourse.ts. -->

Motion primitive for a squid jetting with an optional reversal. It returns an `IAutoMovieMotionMovementEntity` whose `jet` course spreads the mantle and funnel dimensions, timing, initial course and reversal second.

It calls no function. The mantle contractions, thrust reversal and resulting path are computed by the Motion compiler in `packages/motions/src/internal/motion-compiler/movement/course/prepareMovementCourse.ts#prepareMovementCourse`, from `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
