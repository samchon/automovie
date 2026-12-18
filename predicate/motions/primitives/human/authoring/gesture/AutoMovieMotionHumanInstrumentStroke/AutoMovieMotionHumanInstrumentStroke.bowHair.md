# packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.bowHair

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.bowHair

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.bowHair #0f7a505 Opened declareHumanBowHair and the compiler's prepareHumanOperand. -->

Motion primitive for one bow stroke. It returns `IAutoMovieMotionHumanPartDrawAcross`. Its one call is `packages/motions/src/internal/bowed-string-motion/declareHumanBowHair.ts#declareHumanBowHair`, which builds a declaration: the right arm, the hair from frog to tip, the string as the bar, the caller's sounding point, tilt, travel and clearance, a level forearm and the four instant names. Nothing is computed.

The arm path that keeps the hair on the point would be a compiler operation. `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` has no `drawAcross` case, so the compiler currently refuses this operand with "no service" and the stroke does not play.
