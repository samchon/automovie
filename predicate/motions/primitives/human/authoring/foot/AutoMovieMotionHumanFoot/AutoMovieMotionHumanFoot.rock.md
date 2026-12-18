# packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.rock

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.rock

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.rock #b75b3e3 Read the method and plant. -->

Motion primitive. It declares a standing foot that rises about a kept point and lies flat again: a `footPlant` with four turn keys at `start`, `peak`, `holdEnd` (or `peak` when absent) and `end`, the middle two carrying the caller's `angle` as `rise`. It calls `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.plant`, which wraps the props. Only the missing-value default is applied. The motion compiler turns these keys into the sole's pose for the body, in `packages/motions/src/internal/foot/footPlant.ts#footPlant`. The result is an `IAutoMovieMotionHumanPartFootPlant`.
