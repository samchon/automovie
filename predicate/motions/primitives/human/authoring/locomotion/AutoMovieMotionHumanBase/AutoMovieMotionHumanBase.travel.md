# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.travel

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.travel

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.travel #355e548 Read the whole method. -->

Motion primitive. It declares a route that the body walks or runs between two instants: a `travel` part with the arrival frame, passed frames, pace, gait, facing and window. It calls nothing. Footfalls, speed and standing at either end are planned by `packages/motions/src/internal/base/baseTravel.ts#baseTravel` from the returned `IAutoMovieMotionHumanPartTravel`.
