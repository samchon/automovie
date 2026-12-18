# packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.stickStroke

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.stickStroke

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.stickStroke #2f379e6 Opened declareHumanStickStroke and the compiler's measurePhaseLength, measurePhaseTravel, prepareHumanOperand and reachArm. -->

Motion primitive for one stick hit. It returns `IAutoMovieMotionHumanTimedOperation` over `IAutoMovieMotionHumanPartReachArm`. Its one call is `packages/motions/src/internal/percussion-strokes/declareHumanStickStroke.ts#declareHumanStickStroke`, which builds a declaration: a raised frame at the caller's height above the surface, `transport` phase lengths for the lift and the fall, and a reach with the stick's face as the held effector from raised to the surface and back.

The compiler settles the seconds in `packages/motions/src/internal/phase-clock/measurePhaseLength.ts#measurePhaseLength`, measures the travel in `packages/motions/src/internal/phase-clock/measurePhaseTravel.ts#measurePhaseTravel` and solves the arm in `packages/motions/src/internal/reach/reachArm.ts#reachArm`, reached through `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
