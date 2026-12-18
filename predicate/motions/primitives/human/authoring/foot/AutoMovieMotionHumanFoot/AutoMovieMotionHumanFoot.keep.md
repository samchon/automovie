# packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.keep

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.keep

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.keep #f9c5ac0 Read the method and plant. -->

Motion primitive. It declares that a foot stays where it is until the instant given as `end`, on a window opening at `start` with a `fall` of zero. Its only call is `packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.plant`, which builds the `footPlant` declaration. It does no arithmetic. The motion compiler decides what the sole bears on and when the leaving foot is free. The return type is `IAutoMovieMotionHumanPartFootPlant`, solved by `packages/motions/src/internal/foot/footPlant.ts#footPlant`.
