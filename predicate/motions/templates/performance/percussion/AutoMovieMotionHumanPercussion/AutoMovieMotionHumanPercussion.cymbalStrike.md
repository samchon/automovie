# packages/motions/src/templates/performance/percussion/AutoMovieMotionHumanPercussion.ts#AutoMovieMotionHumanPercussion.cymbalStrike

## @evidence ../../../../../../packages/motions/src/templates/performance/percussion/AutoMovieMotionHumanPercussion.ts#AutoMovieMotionHumanPercussion.cymbalStrike

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/performance/percussion/AutoMovieMotionHumanPercussion.ts#AutoMovieMotionHumanPercussion.cymbalStrike #b20301f Opened the method, strikeHumanStick.ts, declareHumanStickStroke.ts and STICK_STROKE.ts. -->

Motion template for striking a cymbal. Paths are under `packages/motions/src/`. The method names the cymbal's `edge` site and calls `internal/percussion-strokes/strikeHumanStick.ts#strikeHumanStick`, which states raise, contact and recover goals and transport phases with `internal/percussion-strokes/declareHumanStickStroke.ts#declareHumanStickStroke` over a ranged height, a kept grip, and runs `internal/percussion-strokes/STICK_STROKE.ts#STICK_STROKE` from `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The height draw, the travel times and the arm are the compiler's, in `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
