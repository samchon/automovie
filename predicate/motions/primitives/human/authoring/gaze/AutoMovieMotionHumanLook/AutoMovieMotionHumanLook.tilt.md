# packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.tilt

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.tilt

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/gaze/AutoMovieMotionHumanLook.ts#AutoMovieMotionHumanLook.tilt #cc1b7bb Read the whole function, which calls nothing, and prepareHumanLookTilt.ts. -->

Motion primitive. It returns the declaration `IAutoMovieMotionHumanPartLookTilt` (`{ type: "lookTilt", props }`) for a head roll toward a shoulder, keeping a fixed angle or a skill range as given. Nothing is called.

Reading the range at the performer's skill and writing neck and head angles are computed by the compiler's `packages/motions/src/internal/gaze/prepareHumanLookTilt.ts#prepareHumanLookTilt`.
