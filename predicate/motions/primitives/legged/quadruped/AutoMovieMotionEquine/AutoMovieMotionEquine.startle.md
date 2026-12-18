# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.startle

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.startle

Motion primitive for a startle in place. It is a shift of authored amplitudes, 0.05 m down and 0.06 m back, that belong to the act.

It calls `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.shift`, which builds the keys through `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. The Motion compiler computes the limb motion over the planted hooves; no movement service reads `leggedPose` yet.
