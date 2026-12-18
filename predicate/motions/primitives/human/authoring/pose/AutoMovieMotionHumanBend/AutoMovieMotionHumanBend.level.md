# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.level

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.level

Motion primitive. It returns the declaration `IAutoMovieMotionHumanReachLevel` (`{ type: "level" }`), asking for a level upper arm, with no input and no call.

The shoulder angles that keep the arm level depend on the body and the hand's goal, so the compiler's `packages/motions/src/internal/reach/reachArm.ts#reachArm` finds them.
