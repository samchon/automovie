# packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.press

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.press

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.press #9648bab Read the function, declareHumanPress and the operand dispatch in full. -->

This Motion primitive declares one fingertip pressing a key, button or string and rising again. It returns an `IAutoMovieMotionHumanPartPressSites` built by `packages/motions/src/internal/hand/declareHumanPress.ts#declareHumanPress`, which turns the single key and its optional drive into one contact that touches at `start`, lands at `time`, holds to `holdEnd` and rests at `end`, with the arms kept. No pose, path or distance is computed.

The operand type is `pressSites`, and `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` has no case for it, so the compiler currently refuses it as unserved.
