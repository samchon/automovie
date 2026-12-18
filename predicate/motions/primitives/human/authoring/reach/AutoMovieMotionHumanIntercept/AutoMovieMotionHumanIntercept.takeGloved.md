# packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.takeGloved

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.takeGloved

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.takeGloved #57ff10c Read the function and the prepareHumanOperand cases. -->

Motion primitive. It declares a catch in a worn glove by moving the pocket's target and hand into a `pocket` receiver on an `intercept` part. It does no arithmetic. The compiler does not yet serve `intercept` (no such case in `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`).
