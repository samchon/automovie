# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.workUnderCar

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.workUnderCar

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.workUnderCar #07bc2c1 Opened the method, reachUnderbody.ts, UNDERBODY_REACH.ts and prepareBuiltinMotion.ts. -->

Motion template for reaching an underbody point while lying. Paths are under `packages/motions/src/`. The method forwards to `internal/worksite-actions/reachUnderbody.ts#reachUnderbody`, which declares a palm reach with `AutoMovieMotionHumanReach.arm` on the caller's frame, states phases of the caller's seconds and runs the side's constant from `internal/worksite-actions/UNDERBODY_REACH.ts#UNDERBODY_REACH`, a composition of `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion` that requires a lying entry with that hand free. The reach is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
