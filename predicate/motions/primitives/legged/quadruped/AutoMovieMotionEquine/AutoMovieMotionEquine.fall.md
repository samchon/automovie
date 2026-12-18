# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.fall

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.fall

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.fall #af5854b Opened AutoMovieMotionEquine.ts and declareEquineAct.ts. -->

Motion primitive for a fall from a gallop onto one side and the rise. It keys the side rest from the authored drop, holds it until the slide ends plus the authored stillness, passes the chest halfway through the rise and stands.

Those key seconds are the act's timing over authored durations. It calls `packages/motions/src/internal/equine-posture/declareEquineAct.ts#declareEquineAct` for the carried fields. The slide, the impact and each posture are computed by the compiler, which serves no `leggedPose` movement yet.
