# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.cprReach

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.cprReach

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.cprReach #6b443ba Opened the method, placeCprHands.ts, CPR_PALMS.ts and prepareBuiltinMotion.ts. -->

Motion template for placing both palms for compressions. Paths are under `packages/motions/src/`. The method forwards to `internal/physical-care/placeCprHands.ts#placeCprHands`, which declares a two-arm reach to the caller's palm frames with `AutoMovieMotionHumanReach.both` allowing the trunk to lean, states phases of the caller's seconds and runs `internal/physical-care/CPR_PALMS.ts#CPR_PALMS`, a composition of `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion` that requires a kneeling entry. The reach and lean are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
