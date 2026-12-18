# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.seatedHold

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.seatedHold

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.seatedHold #cb0b705 Opened the method, everydaySeatedHold.ts, EVERYDAY_SEATED_HOLD.ts, prepareBuiltinMotion.ts and prepareHumanOperand.ts. -->

Motion template for a seated turn, look or tilt. Paths are under `packages/motions/src/`. `internal/everyday/everydaySeatedHold.ts#everydaySeatedHold` puts the requested `trunkTurn`, `lookAt` and `lookTilt` operands on one three-phase clock and hands them to `internal/everyday/EVERYDAY_SEATED_HOLD.ts#EVERYDAY_SEATED_HOLD`, which requires a seated entry and is built by `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The compiler's `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` computes each turn.
