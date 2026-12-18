# packages/motions/src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.facing

## @evidence ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.facing

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.facing #d2b79c4 Opened AutoMovieMotionCondition.ts, judgeMotionCondition.ts and judgeFacing.ts. -->

Motion primitive stating that a body faces a target through an interval. It tags the authored condition `facing` and returns it.

It calls nothing and moves nothing. The compiler's `packages/motions/src/internal/motion-compiler/condition/judgeMotionCondition.ts#judgeMotionCondition` sends it to `packages/motions/src/internal/motion-compiler/condition/judgeFacing.ts#judgeFacing`, which reads both frames on the film, takes the floor bearing between them against the body's heading and `aim`, and reports the spans beyond `half`. No film path calls the judging service yet.
