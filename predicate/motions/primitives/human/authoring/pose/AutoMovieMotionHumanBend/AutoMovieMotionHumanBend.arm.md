# packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.arm

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.arm

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.arm #14cc503 Read the whole function, which calls nothing, and reachBoth.ts and reachArm.ts. -->

Motion primitive. It returns the declaration `IAutoMovieMotionHumanReachPreset` (`{ type: "preset", preset }`), holding only the elbow preset the author chose, and calls nothing.

Where that preset puts the elbow is computed by the compiler when a reach holding the bend is prepared: `packages/motions/src/internal/reach/reachArm.ts#reachArm` or, for two arms, `packages/motions/src/internal/reach/reachBoth.ts#reachBoth`.
