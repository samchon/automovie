# packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.prepareProgress

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.prepareProgress

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.prepareProgress #c9c5e25 Opened the method, prepareHumanPhaseProgress.ts and prepareScalarProgress.ts. -->

Motion primitive profile over a declared span. It returns `IAutoMovieResult<(value: number) => number, IAutoMovieMotionError, null>` and calls `packages/motions/src/internal/phase-clock/prepareHumanPhaseProgress.ts#prepareHumanPhaseProgress`, which refuses a span of equal ends and otherwise returns the reader of `packages/motions/src/internal/phase-clock/prepareScalarProgress.ts#prepareScalarProgress`.

That reader clamps the share of the span to [0, 1] and applies the linear or Core minimum-jerk profile (`AutoMovieCoreMotionSampling.prepareMinimumJerk`). The compiler's own swim and fall services use the same profile. Only the span's two ends and shape enter, so no body or scene change requires a new computation here.
