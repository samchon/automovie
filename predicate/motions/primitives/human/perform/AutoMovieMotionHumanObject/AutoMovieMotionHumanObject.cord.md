# packages/motions/src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.cord

## @evidence ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.cord

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.cord #10bc171 Read the function in full. -->

Declares a soft cord strung between the two ends of a named span of an owner prop. It returns a prop that takes the owner's frame, has no points of its own and records `soft` as a `cord` with the owner's subject, the span and the authored mass and contact.

The length limit between the ends and any gripping hand is the compiler's job; this function only records the request.
