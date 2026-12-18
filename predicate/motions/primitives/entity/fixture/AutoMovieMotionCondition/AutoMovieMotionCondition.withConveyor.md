# packages/motions/src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.withConveyor

## @evidence ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.withConveyor

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.withConveyor #1146643 Opened AutoMovieMotionCondition.ts, judgeMotionCondition.ts and judgeWith.ts. -->

Motion primitive stating that someone walks the way a running conveyor carries them. It names the conveyor's entity and band link as the support of a `with` condition.

It calls nothing; it only copies identifiers. `packages/motions/src/internal/motion-compiler/condition/judgeMotionCondition.ts#judgeMotionCondition` sends `with` to `packages/motions/src/internal/motion-compiler/condition/judgeWith.ts#judgeWith`, which compares the walker's displacement over the window with the band link's own, along the band's direction, within the film slip tolerance. No film path calls the judging service yet.
