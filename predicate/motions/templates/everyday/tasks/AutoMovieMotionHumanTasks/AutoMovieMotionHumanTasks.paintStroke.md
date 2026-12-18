# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.paintStroke

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.paintStroke

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.paintStroke #6f3e631 Opened the method, strokeBrush.ts, AutoMovieMotionHumanTrace.ts, carryHeld.ts, prepareRepeatGripCut.ts, defineHumanCuts.ts and performLayered.ts. -->

Motion template for painting one stroke with a held brush. Paths are under `packages/motions/src/`. The method forwards to `internal/held-surface-actions/strokeBrush.ts#strokeBrush`, which declares a `traceAlong` of the brush's bristle point on the caller's path with `primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.tool`, the kept grip with `internal/prop-custody/carryHeld.ts#carryHeld` and `internal/prop-custody/prepareRepeatGripCut.ts#prepareRepeatGripCut`, and runs `internal/layered-action/performLayered.ts#performLayered`. The bristle path and arm are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
