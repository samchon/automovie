# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.overShoulderGlance

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.overShoulderGlance

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.overShoulderGlance #c476eca Opened the method, everydayLook.ts, declareDrawnLook.ts, EVERYDAY_LOOK.ts, prepareBuiltinMotion.ts and prepareHumanOperand.ts. -->

Motion template for a glance behind one shoulder. Paths are under `packages/motions/src/`. It fixes the recruitment to `trunk` and calls `internal/everyday/everydayLook.ts#everydayLook` without a field, which states the cue wait, the turn and the dwell with `internal/everyday/declareDrawnLook.ts#declareDrawnLook` for `internal/everyday/EVERYDAY_LOOK.ts#EVERYDAY_LOOK` (built by `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`). The `lookAt` is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
