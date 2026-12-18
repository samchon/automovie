# packages/motions/src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.clear

## @evidence ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.clear

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.clear #4c8375b Opened AutoMovieMotionCondition.ts, judgeMotionCondition.ts and judgeClear.ts. -->

Motion primitive stating that passing bodies keep their margins apart. It tags the authored bodies and margins `clear`.

It calls no function. The judgement is the Motion compiler's: `packages/motions/src/internal/motion-compiler/condition/judgeMotionCondition.ts#judgeMotionCondition` sends `clear` to `packages/motions/src/internal/motion-compiler/condition/judgeClear.ts#judgeClear`, which places each mover's floor outline through the window and measures the gap between outlines against the larger margin. No film path calls the judging service yet.
