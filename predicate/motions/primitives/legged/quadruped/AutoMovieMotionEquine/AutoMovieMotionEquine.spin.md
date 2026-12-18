# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.spin

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.spin

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.spin #39d7e90 Opened AutoMovieMotionEquine.ts and declareEquineAct.ts. -->

Motion primitive for turning in place. It declares the total heading change, a 15 degree round limit, the pivot hooves and the step order from the outside fore.

The sign of the turn picks which side is outside; no step is computed. It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct` for the entity and ground, and replaces the keys. Splitting the turn into rounds and placing hooves is the compiler's work, not yet served for `leggedPose`.
