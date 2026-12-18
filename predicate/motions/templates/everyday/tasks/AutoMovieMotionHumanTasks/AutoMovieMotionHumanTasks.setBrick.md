# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.setBrick

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.setBrick

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.setBrick #f8579a7 Opened the method, layBrick.ts, AutoMovieMotionHumanCustody.ts and performLayered.ts. -->

Motion template for bedding a held brick on its course. Paths are under `packages/motions/src/`. The method forwards to `internal/worksite-actions/layBrick.ts#layBrick`, which declares a `custodyPlace` with `primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.place` of the bedding site on the caller's course frame, states phases of the caller's seconds and runs `internal/layered-action/performLayered.ts#performLayered`. The transport, the release and the arm are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
