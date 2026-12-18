# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rear

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rear

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.rear #434b4aa Opened AutoMovieMotionEquine.ts, declareEquineAct.ts and prepareMovements.ts. -->

Motion primitive for a horse rearing. It holds a `rear` posture of the authored pitch after a 0.06 m gathering shift, ending square.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`, a declaration builder that lays the keys on the authored entry, hold and exit seconds. Balancing over the hind hooves is computed by the compiler, whose `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `leggedPose` case yet.
