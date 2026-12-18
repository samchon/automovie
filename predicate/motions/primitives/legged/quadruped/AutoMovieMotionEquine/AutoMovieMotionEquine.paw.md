# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.paw

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.paw

Motion primitive for pawing. It alternates one forehoof between 0.12 m ahead and 0.08 m behind its rest place, unloaded, over the authored strokes spread evenly across the hold.

It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct`. Scraping the ground and balancing on three legs are computed by the compiler, which has no `leggedPose` case yet.
