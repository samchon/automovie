# packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.jointOrbit

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.ts#AutoMovieMotionHumanRepeat.jointOrbit

Motion primitive for bones that circle through shares of their clinical ranges. It returns `IAutoMovieMotionHumanRepeatOrbit`, the given bones and signed shares tagged `orbit`, and calls nothing. No compiler operation reads those shares today: `packages/motions/src/internal/repeat-placement/prepareHumanRepeatedStroke.ts#prepareHumanRepeatedStroke` sends every stroke that is not `joint` down the arm path, so composed at top level this declaration moves no listed bone. Only the joint kernel that the compiler already owns could play it, once it reads an orbit.
