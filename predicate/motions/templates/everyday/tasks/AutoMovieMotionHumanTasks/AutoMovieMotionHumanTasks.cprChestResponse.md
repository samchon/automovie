# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.cprChestResponse

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.cprChestResponse

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.cprChestResponse #3d30c85 Opened the method, yieldChest.ts, CHEST_YIELD.ts and prepareBuiltinMotion.ts. -->

Motion template for a casualty's chest under a pressing hand. Paths are under `packages/motions/src/`. The method forwards to `internal/physical-care/yieldChest.ts#yieldChest`, which declares a `bearingCompress` of the sternum with `primitives/human/authoring/navigation/AutoMovieMotionHumanBearing.ts#AutoMovieMotionHumanBearing.compress` from the caller's pressing frame and depth, and runs `internal/physical-care/CHEST_YIELD.ts#CHEST_YIELD`, a composition of `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion` requiring a lying entry. The sternum's yield is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
