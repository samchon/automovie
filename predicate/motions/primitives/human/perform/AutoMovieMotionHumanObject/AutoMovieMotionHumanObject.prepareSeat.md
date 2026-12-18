# packages/motions/src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prepareSeat

## @evidence ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prepareSeat

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanObject.ts#AutoMovieMotionHumanObject.prepareSeat #ff63af2 Read the function in full. -->

Names a seat of an object for the actions that sit on it. It searches the model's affordances for the seat with the given id, or the first seat when none is given, and returns a seat record with the carrier and the seat's depth, back, working height, astride, mount, footrest and handhold names.

The lookup is a selection from authored data. Posing the sitter on the seat and keeping it there is the compiler's work.
