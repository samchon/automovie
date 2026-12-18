# packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.climbing

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.climbing

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.climbing #71f4111 Read the whole method. -->

Motion primitive declaring a clock length from a stair climb. The result is an operation length naming a `stepClimb` operation and any events such as `arrived` that bound the phase. There is no call and no arithmetic: the seconds come from the motion compiler's solution of the climb, through `packages/motions/src/internal/motion-compiler/timing/timeHumanStairs.ts#timeHumanStairs`.
