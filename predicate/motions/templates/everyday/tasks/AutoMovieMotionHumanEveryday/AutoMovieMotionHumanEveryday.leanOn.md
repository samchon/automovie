# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.leanOn

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.leanOn

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.leanOn #cc5ffde Opened the method, everydayLeanOn.ts, EVERYDAY_LEAN_ON.ts, prepareBuiltinMotion.ts and prepareHumanOperand.ts. -->

Motion template for leaning on a wall or rail. Paths are under `packages/motions/src/`. `internal/everyday/everydayLeanOn.ts#everydayLeanOn` states posture keys (the standing posture tilted by the given angle, its sign set by the bearing part) and three contacts as one `support` operand for `internal/everyday/EVERYDAY_LEAN_ON.ts#EVERYDAY_LEAN_ON`, built by `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The balance and contact solving belong to `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
