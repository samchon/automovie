# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.campOut

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.campOut

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.campOut #f23c7ae Opened AutoMovieMotionEquine.ts and declareEquineAct.ts. -->

Motion primitive for standing camped out. It places both hind hooves 0.2 m behind rest and raises the tail 40 degrees.

It calls only array mapping and `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. Stepping the hooves back and holding the trunk over them is the compiler's computation, not served yet.
