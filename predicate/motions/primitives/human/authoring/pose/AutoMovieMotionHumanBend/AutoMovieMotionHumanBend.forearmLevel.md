# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.forearmLevel

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.forearmLevel

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.forearmLevel #4be463a Read the whole function and its cited source note, which calls nothing, and reachArm.ts. -->

Motion primitive. It returns the constant declaration `IAutoMovieMotionHumanReachForearmLevel` (`{ type: "forearmLevel" }`), the level forearm with the elbow out of a sculler's draw cited in the JSDoc. No value is computed and nothing is called.

The elbow position that satisfies the constraint is found by the compiler's `packages/motions/src/internal/reach/reachArm.ts#reachArm` for the body and the goal at hand.
