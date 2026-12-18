# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanDuck.ts#AutoMovieMotionHumanDuck.under

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanDuck.ts#AutoMovieMotionHumanDuck.under

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanDuck.ts#AutoMovieMotionHumanDuck.under #6bfc5a2 Read the whole function, which calls nothing, and prepareKeepClear.ts. -->

Motion primitive. It returns the declaration `IAutoMovieMotionHumanPartKeepClear`: the head regions `crown`, `forehead` and `headBack` stay `margin` away from the edge's surface frame between `start` and `end`. The caller's values are copied; nothing is called.

How far the head sinks and the pose that does it are computed by the compiler's `packages/motions/src/internal/motion-compiler/coupled/prepareKeepClear.ts#prepareKeepClear`.
