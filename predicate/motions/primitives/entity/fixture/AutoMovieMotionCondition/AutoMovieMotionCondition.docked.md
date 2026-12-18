# packages/motions/src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.docked

## @evidence ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.docked

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.docked #612a512 Opened AutoMovieMotionCondition.ts, judgeMotionCondition.ts and judgeStanding.ts. -->

Motion primitive stating that an elevator waits open at a landing. It reads the authored landing height and the open values of the doors that serve it, and requires those joint values through a `standing` condition between the two instants.

It calls only array functions that look up authored values; no value is derived. The judgement against the film belongs to `packages/motions/src/internal/motion-compiler/condition/judgeMotionCondition.ts#judgeMotionCondition`, whose `standing` branch is `packages/motions/src/internal/motion-compiler/condition/judgeStanding.ts#judgeStanding`: it reads the named joints' travels against these values within the film refinement. No film path calls the judging service yet.
