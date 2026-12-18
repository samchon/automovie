# packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.shape

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.shape

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.shape #8235318 Read the function, the operand dispatch and handShape in full; the function only wraps its props. -->

This Motion primitive declares the fingers of one hand holding a named shape over a window, optionally curled. It returns an `IAutoMovieMotionHumanPartHandShape`, the operand `handShape` with its props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` serves it with `packages/motions/src/internal/hand/handShape.ts#handShape`. The compiler takes the shape's joint table, adds the curl to the four fingers, clamps each joint to the body's range and writes a replacing joint track over the influence of the window.
