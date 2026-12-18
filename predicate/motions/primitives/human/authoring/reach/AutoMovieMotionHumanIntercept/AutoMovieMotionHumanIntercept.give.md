# packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.give

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.give

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.give #928989c Read the function and the prepareHumanOperand cases. -->

Motion primitive. It declares stopping a prop with open hands without keeping it: the hands go into a `surface` receiver on an `intercept` part. The give is not calculated by the function, and the compiler has no `intercept` service to calculate it yet.
