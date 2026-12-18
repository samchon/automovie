# packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.beatFigure

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.beatFigure

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanInstrumentStroke.ts#AutoMovieMotionHumanInstrumentStroke.beatFigure #3a0c7c0 Opened declareHumanBeatFigure, HUMAN_BEAT_FIGURE_HALF, HUMAN_BEAT_FIGURE_RISE, and the compiler's preparePhaseTimingAnchor, prepareHumanOperand, readHumanSide and reachArm. -->

Motion primitive for conducting. It returns `IAutoMovieMotionHumanTimedOperation` over `IAutoMovieMotionHumanPartSided`. Its one call is `packages/motions/src/internal/conducting/declareHumanBeatFigure.ts#declareHumanBeatFigure`, which builds a declaration.

That builder repeats the authored ictuses over the bars, names the beats, and states `beat` phase lengths from a tempo or a cue source with a reach that traces a `rebound` path in a frame measured from the shoulder and arm. The path's size and rebound are the data `packages/motions/src/internal/conducting/HUMAN_BEAT_FIGURE_HALF.ts#HUMAN_BEAT_FIGURE_HALF` and `packages/motions/src/internal/conducting/HUMAN_BEAT_FIGURE_RISE.ts#HUMAN_BEAT_FIGURE_RISE`. Its arithmetic numbers the beats and mirrors the path by side.

The compiler reads each beat's second in `packages/motions/src/internal/phase-clock/preparePhaseTimingAnchor.ts#preparePhaseTimingAnchor`, picks the hand that holds the baton in `packages/motions/src/internal/motion-compiler/composition/readHumanSide.ts#readHumanSide` and computes the arm along the trace in `packages/motions/src/internal/reach/reachArm.ts#reachArm`, reached through `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
