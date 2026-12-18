# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.muzzle

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.muzzle

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.muzzle #a91eeed Opened AutoMovieMotionEquineFace.ts and declareEquineAct.ts. -->

Motion primitive for bringing the muzzle to a point, to graze, drink or greet. It reaches the `muzzle` effector to the authored world point.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. Lowering the neck and head to the point is solved by the compiler; no movement service reads this yet.
