# packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.wormUndulation

## @evidence ../../../../../../packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.wormUndulation

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.wormUndulation #6cf375d Opened AutoMovieMotionInvertebrate.ts and AutoMovieMotionSnake.ts. -->

Motion primitive for a nematode's lateral undulation. The type omits bias, and the function forwards the rest to the snake's serpentine wave.

It calls `packages/motions/src/primitives/entity/animal/AutoMovieMotionSnake.ts#AutoMovieMotionSnake.serpentine`, a declaration builder for a `wave` travel. The wave along the body is computed by the Motion compiler from that declaration in `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`.
