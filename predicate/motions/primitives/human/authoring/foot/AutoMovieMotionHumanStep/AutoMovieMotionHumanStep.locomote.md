# packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.locomote

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.locomote

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.locomote #bf936c2 Read the whole method. -->

Motion primitive. It declares travel in a mode, along a path or in place, through a medium or on terrain, by returning a `stepLocomote` record of the caller's mode, path, pace, facing, terrain, medium and window. It calls nothing. The motion compiler turns the mode into cycles and footfalls: `packages/motions/src/internal/step/stepLocomote.ts#stepLocomote` receives the `IAutoMovieMotionHumanPartStepLocomote`.
