# packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.dip

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.dip

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.dip #7c2ab3c Read the whole method. -->

Motion primitive. It declares a hip dip as footwork without a step: the window runs from the start to the end instant and one `sink` key holds the given depth at the deepest instant. It copies those values and calls nothing. The motion compiler bends the legs: `packages/motions/src/internal/base/baseFootwork.ts#baseFootwork` reads the returned `IAutoMovieMotionHumanPartFootwork`.
