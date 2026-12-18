# packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.on

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.on

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.on #5995cc4 Read the function, the operand dispatch, gripOn and planGrip in full; the function only wraps its props. -->

This Motion primitive declares a hand reaching a site, closing on it, carrying it through stages and letting go. It returns an `IAutoMovieMotionHumanPartGripOn`, the operand `gripOn` with its props, and calls no function.

`packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` runs `packages/motions/src/internal/grip/gripOn.ts#gripOn`, which calls `packages/motions/src/internal/grip/planGrip.ts#planGrip` without acquisition verification. That planner admits the authored combination, decides custody, chooses the grasp and digits, rewrites stages that move the gripped prop into hand goals, fits the arm, closes and opens the fingers and records claims, contacts, holds, events and any placement.
