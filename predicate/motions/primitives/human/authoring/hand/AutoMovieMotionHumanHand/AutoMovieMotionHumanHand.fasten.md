# packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.fasten

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.fasten

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.fasten #951e9e8 Read the function, the operand dispatch and prepareHumanHandFasten in full; the function only wraps its props. -->

This Motion primitive declares passing a button through its opening or drawing a zip with a thumb-and-index pinch, to close or open it. It returns an `IAutoMovieMotionHumanPartHandFasten`, the operand `handFasten` with its props, and calls no function.

The compiler serves it from `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` with `packages/motions/src/internal/prepared-tracks/prepareHumanHandFasten.ts#prepareHumanHandFasten`. It solves the pinch width from the fastener's faces, fits the wrist stroke and arm, drives the slider and any turning button, checks the displayed pads against the faces and publishes `pinched` and `fastened`.
