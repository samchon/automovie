# packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanToolUse.ts#AutoMovieMotionHumanToolUse.useTool

## @evidence ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanToolUse.ts#AutoMovieMotionHumanToolUse.useTool

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanToolUse.ts#AutoMovieMotionHumanToolUse.useTool #33740ab Read the template, useHumanTool, its arm, clock and stroke declarations. -->

Motion template. `useTool` returns a prepared-action result from `packages/motions/src/internal/tool-use/useHumanTool.ts#useHumanTool`, which declares a custody grip, the arm's contact and repeated strokes from `packages/motions/src/internal/tool-use/declareHumanToolArm.ts#declareHumanToolArm` and the clock from `packages/motions/src/internal/tool-use/declareHumanToolClock.ts#declareHumanToolClock`. The stroke shapes and paces of `packages/motions/src/internal/tool-use/declareHumanToolStroke.ts#declareHumanToolStroke` are constants that cite measured hammering, sawing and turning; the compiler computes the motion.
