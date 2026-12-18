# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanRitual.ts#AutoMovieMotionHumanRitual.genuflect

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanRitual.ts#AutoMovieMotionHumanRitual.genuflect

Motion template for a genuflection. Paths are under `packages/motions/src/`. It states the right-knee, no-hold, rising kneel in `internal/standing-transitions/standingTransitionsGenuflect.ts#standingTransitionsGenuflect` and runs it as `internal/everyday/everydayKneel.ts#everydayKneel`, which declares the kneel operation and any `balanceKeep` from `internal/everyday/declareEverydayBalance.ts#declareEverydayBalance` over `internal/everyday/EVERYDAY_KNEEL.ts#EVERYDAY_KNEEL` (built by `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`). The body's descent is computed by the compiler's `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
