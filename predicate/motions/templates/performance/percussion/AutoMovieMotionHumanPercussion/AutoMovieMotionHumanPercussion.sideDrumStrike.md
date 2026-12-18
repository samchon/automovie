# packages/motions/src/templates/performance/percussion/AutoMovieMotionHumanPercussion.ts#AutoMovieMotionHumanPercussion.sideDrumStrike

## @evidence ../../../../../../packages/motions/src/templates/performance/percussion/AutoMovieMotionHumanPercussion.ts#AutoMovieMotionHumanPercussion.sideDrumStrike

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/performance/percussion/AutoMovieMotionHumanPercussion.ts#AutoMovieMotionHumanPercussion.sideDrumStrike #51bac62 Opened the method, strikeHumanStick.ts, declareHumanStickStroke.ts and STICK_STROKE.ts. -->

Motion template for striking a side drum. Paths are under `packages/motions/src/`. The method names the drum's `head` site and calls `internal/percussion-strokes/strikeHumanStick.ts#strikeHumanStick`; `internal/percussion-strokes/declareHumanStickStroke.ts#declareHumanStickStroke` states the raised, struck and recovering goals of the held stick's `face`, and `internal/percussion-strokes/STICK_STROKE.ts#STICK_STROKE` is the composition. The template computes nothing; `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` computes the stroke.
