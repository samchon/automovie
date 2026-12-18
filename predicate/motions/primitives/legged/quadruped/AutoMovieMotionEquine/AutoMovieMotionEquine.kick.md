# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.kick

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.kick

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.kick #c4ae6ff Opened AutoMovieMotionEquine.ts and declareEquineAct.ts. -->

Motion primitive for a two-hoof kick. It raises the hindquarters 15 degrees and sends each hind hoof to its authored world point.

It calls only array mapping and `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. Solving the hind legs to the targets over the planted fores is compiler work that no movement service does yet.
