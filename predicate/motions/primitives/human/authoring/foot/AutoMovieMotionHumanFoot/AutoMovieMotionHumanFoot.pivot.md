# packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.pivot

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.pivot

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.pivot #69cab1e Read the method and plant. -->

Motion primitive. It declares a turn about the ball or heel of a standing foot, held to the act's `end`: turn keys at the start, at `end` with the caller's `yaw` and heel `rise`, and, when `back` is given, a key that returns. It calls only `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.plant`. No angle or time is derived. Fitting the turn to the leg and floor is the motion compiler's work, done by `packages/motions/src/internal/foot/footPlant.ts#footPlant` from the returned `IAutoMovieMotionHumanPartFootPlant`.
