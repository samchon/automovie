# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.coast

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.coast

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.coast #6e5cfe9 Read the whole method. -->

Motion primitive. It declares weightless drifting between an optional push-off and catch, with spin, as a `coast` part. It calls nothing. Momentum, rotation and the catch are for the motion compiler. It returns `IAutoMovieMotionHumanPartCoast`, which the operand dispatch does not serve yet, so the drift waits for that service.
