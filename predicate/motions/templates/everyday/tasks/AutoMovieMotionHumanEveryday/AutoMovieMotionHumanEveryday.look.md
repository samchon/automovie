# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.look

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.look

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.look #4b37d04 Opened the method, everydayLook.ts, ATTENDED_FIELD.ts, declareDrawnLook.ts, EVERYDAY_LOOK.ts, prepareBuiltinMotion.ts and prepareHumanOperand.ts. -->

Motion template for an orienting look. Paths are under `packages/motions/src/`. It calls `internal/everyday/everydayLook.ts#everydayLook` with the attended field `internal/everyday/ATTENDED_FIELD.ts#ATTENDED_FIELD`, so an uncued target outside it is refused by the compiler. `internal/everyday/declareDrawnLook.ts#declareDrawnLook` states the reaction, turn and dwell as ranges and measurement requests for `internal/everyday/EVERYDAY_LOOK.ts#EVERYDAY_LOOK` (`internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`), and `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` turns eyes, head and trunk.
