# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.ropeTranslation

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.ropeTranslation

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.ropeTranslation #e95b02e Read the whole method. -->

Motion primitive. It declares an entity movement of type `translation` from the given frame and velocity, so a climb can follow a moving anchor. No position is evaluated; the motion compiler samples the movement over film time from the `IAutoMovieMotionMovementEntity` when `prepareBaseClimb` reads the anchor.
