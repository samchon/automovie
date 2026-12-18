# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.brace

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.brace

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.brace #ca33a79 Read the whole method. -->

Motion primitive. It declares a braced stance against a force, with the set instant, what it meets, any pads, and the force's origin and balance correction, returned as a `brace` part. There is no call. Widening and lowering the stance to hold that force is the motion compiler's work, in `packages/motions/src/internal/base/baseBrace.ts#baseBrace`, from the `IAutoMovieMotionHumanPartBrace`.
