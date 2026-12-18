# packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.stance

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.stance

Motion primitive naming a side rule. It returns `IAutoMovieMotionHumanSideRule.IStance`, `{ type: "stance", foot }`, and calls no function.

Which side the entered stance puts forward depends on the feet at entry, so the compiler reads it in `packages/motions/src/internal/motion-compiler/composition/readHumanSide.ts#readHumanSide`.
