# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.buck

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.buck

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.buck #86f4e80 Opened AutoMovieMotionEquine.ts, declareEquineAct.ts and prepareMovements.ts. -->

Motion primitive for one buck or a run of crow hops. It alternates `buck` keys of the negated authored pitch with stands, spreading their shares evenly over the hold.

The share fraction is the authored count's own spacing of keys. It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`, which converts shares into times. The leg and trunk motion is the compiler's; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `leggedPose` today.
