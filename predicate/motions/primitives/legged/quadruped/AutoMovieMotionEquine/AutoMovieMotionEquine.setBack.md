# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.setBack

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.setBack

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.setBack #de2a98d Opened AutoMovieMotionEquine.ts, declareEquineAct.ts and prepareMovements.ts. -->

Motion primitive for setting back against a rope. It holds a stopped stand at the authored pitch between entry and exit.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. It reads no rope and pulls nothing; the weight on the hocks is computed by the compiler, and `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `leggedPose` case yet.
