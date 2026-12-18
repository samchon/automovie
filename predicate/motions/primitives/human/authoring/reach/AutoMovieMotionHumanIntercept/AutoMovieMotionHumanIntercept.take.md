# packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.take

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.take

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/reach/AutoMovieMotionHumanIntercept.ts#AutoMovieMotionHumanIntercept.take #c6bd0ac Read the function and the prepareHumanOperand cases. -->

Motion primitive. It declares a one-handed catch: it moves the side into a `grip` receiver and returns an `intercept` part with the prop, launch anchor and instants. Nothing of the flight or meeting is computed. There is no `intercept` case in `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`, so the catch is refused at present.
