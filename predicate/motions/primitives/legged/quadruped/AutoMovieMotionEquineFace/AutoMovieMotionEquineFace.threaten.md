# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.threaten

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.threaten

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.threaten #cd08a54 Opened AutoMovieMotionEquineFace.ts, EQUINE_EARS.ts and declareEquineAct.ts. -->

Motion primitive for a threat. It pins both ears back and holds the authored head turns toward the other horse.

It calls the private `aim`, reading `packages/motions/src/internal/equine-posture/EQUINE_EARS.ts#EQUINE_EARS`, and `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. It computes no direction to the other horse; the turns are authored. The pose is the compiler's, not yet served.
