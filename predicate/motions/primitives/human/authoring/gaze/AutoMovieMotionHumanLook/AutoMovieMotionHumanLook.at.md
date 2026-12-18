# packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.at

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.at

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.at #e77bdb6 Read the whole function, which calls nothing, and prepareHumanLookAt.ts. -->

Motion primitive. It returns the declaration `IAutoMovieMotionHumanPartLookAt` around the caller's target, interval and recruitable parts, reading neither target nor pose. Nothing is called.

The eye, head and trunk turns, their lags and ramps are computed by the compiler's `packages/motions/src/internal/gaze/prepareHumanLookAt.ts#prepareHumanLookAt`.
