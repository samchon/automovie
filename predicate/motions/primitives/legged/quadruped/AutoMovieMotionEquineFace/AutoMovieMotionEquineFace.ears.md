# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.ears

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquineFace.ts#AutoMovieMotionEquineFace.ears

Motion primitive for carrying the ears. It states each named ear's authored direction and holds it.

It calls the file's private `aim`, which looks up `packages/motions/src/internal/equine-posture/EQUINE_EARS.ts#EQUINE_EARS` and mirrors the sideways component for the right ear, and `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. Turning the ear joints to those directions is the compiler's, not yet served.
