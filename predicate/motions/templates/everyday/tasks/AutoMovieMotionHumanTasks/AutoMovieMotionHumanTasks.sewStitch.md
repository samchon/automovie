# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.sewStitch

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.sewStitch

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.sewStitch #0a1ddc7 Opened the method, passNeedle.ts, AutoMovieMotionHumanTrace.ts, carryHeld.ts and performLayered.ts. -->

Motion template for one hand-sewn running stitch. Paths are under `packages/motions/src/`. The method forwards to `internal/textile-actions/passNeedle.ts#passNeedle`, which declares a `traceAlong` of the needle's point through the caller's five points with `primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.tool`, the kept grip with `internal/prop-custody/carryHeld.ts#carryHeld`, the caller's digit keys with `AutoMovieMotionHumanHand.sequence` when there are any, and runs `internal/layered-action/performLayered.ts#performLayered` with phases of the caller's seconds. The needle path, the arm and the digits are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
