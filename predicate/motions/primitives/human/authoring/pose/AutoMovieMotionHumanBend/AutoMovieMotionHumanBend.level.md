# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.level

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.level

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.level #5f4d59d Read the whole function, which calls nothing, and reachArm.ts. -->

Motion primitive. It returns the declaration `IAutoMovieMotionHumanReachLevel` (`{ type: "level" }`), asking for a level upper arm, with no input and no call.

The shoulder angles that keep the arm level depend on the body and the hand's goal, so the compiler's `packages/motions/src/internal/reach/reachArm.ts#reachArm` finds them.
