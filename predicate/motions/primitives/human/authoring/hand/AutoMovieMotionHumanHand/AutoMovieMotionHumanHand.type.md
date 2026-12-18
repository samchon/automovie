# packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.type

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.type

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.type #00e2ceb Read the function, declareHumanTypedContacts, the column table and the operand dispatch in full. -->

This Motion primitive declares typing a text on a keyboard prop. It returns an `IAutoMovieMotionHumanPartPressSites` of operand type `pressSites`, carrying the start instant and the contacts from `packages/motions/src/internal/hand/declareHumanTypedContacts.ts#declareHumanTypedContacts`.

That declaration lowercases the text and names the keyboard site of each character, takes the hand and finger from the US QWERTY touch-typing columns of `packages/motions/src/internal/hand/HUMAN_TOUCH_TYPING_COLUMNS.ts#HUMAN_TOUCH_TYPING_COLUMNS` unless one hand is named, and keeps a stated pause after a key. No keystroke time or pose is computed here, and `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` does not yet serve `pressSites`.
