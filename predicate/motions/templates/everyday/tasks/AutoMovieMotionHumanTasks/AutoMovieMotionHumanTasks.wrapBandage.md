# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.wrapBandage

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.wrapBandage

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.wrapBandage #28aa046 Opened the method, wrapLimb.ts, AutoMovieMotionHumanTrace.ts, carryHeld.ts, prepareRepeatGripCut.ts and performLayered.ts. -->

Motion template for one pass of a bandage roll around a limb. Paths are under `packages/motions/src/`. The method forwards to `internal/physical-care/wrapLimb.ts#wrapLimb`, which declares a `traceAlong` of the roll's point along the caller's path with `primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.tool`, the kept grip with `internal/prop-custody/carryHeld.ts#carryHeld` and `internal/prop-custody/prepareRepeatGripCut.ts#prepareRepeatGripCut`, and runs `internal/layered-action/performLayered.ts#performLayered`. The path and arm are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
