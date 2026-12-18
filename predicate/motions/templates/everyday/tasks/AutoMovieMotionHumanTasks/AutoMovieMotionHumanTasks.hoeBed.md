# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.hoeBed

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.hoeBed

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.hoeBed #363a2ef Opened the method, drawHoe.ts, AutoMovieMotionHumanTrace.ts, carryHeld.ts, defineHumanCuts.ts, defineHumanCutRow.ts and performLayered.ts. -->

Motion template for one hoe draw over a bed. Paths are under `packages/motions/src/`. The method forwards to `internal/held-surface-actions/drawHoe.ts#drawHoe`, which declares a `traceAlong` of the blade through the caller's four points with `primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.tool`, the kept grip with `internal/prop-custody/carryHeld.ts#carryHeld`, a cut row with `internal/action-cuts/defineHumanCuts.ts#defineHumanCuts` and phases of the caller's seconds, then runs `internal/layered-action/performLayered.ts#performLayered`. The blade's path and the arm are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
