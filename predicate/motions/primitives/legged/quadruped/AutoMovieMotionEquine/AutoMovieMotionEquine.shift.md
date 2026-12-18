# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.shift

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.shift

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.shift #194d7e2 Opened AutoMovieMotionEquine.ts, declareEquineAct.ts and prepareMovements.ts. -->

Motion primitive for shifting the body over planted hooves. It holds the authored `shift` offset in a standing key and returns to square.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`, a declaration builder. Keeping the hooves planted while the body moves is computed by the compiler; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` does not serve `leggedPose` yet.
