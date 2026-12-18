# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.standUp

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.standUp

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.standUp #97e2c69 Read the whole method. -->

Motion primitive. It declares a rise from a fixed seat, keeping the heading: a `standUp` part with the instants and the hand support. It calls nothing; the trunk, legs and timing of the rise belong to `packages/motions/src/internal/base/baseStandUp.ts#baseStandUp`, which takes this `IAutoMovieMotionHumanPartStandUp`. That service serves only a rise toward the front from a seated entry: a high seat with a foot off the floor, a `none` push, and an armrest push without both armrests are refused.
