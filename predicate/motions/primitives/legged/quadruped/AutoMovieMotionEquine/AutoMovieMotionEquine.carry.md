# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.carry

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.carry

Motion primitive for carrying the head and neck in a doze, flehmen or yawn. It looks up the named carriage's neck and head pitch in `packages/motions/src/internal/equine-posture/EQUINE_CARRIAGES.ts#EQUINE_CARRIAGES` and holds them.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. The turn into and out of the carriage is the compiler's, which serves no `leggedPose` movement yet.
