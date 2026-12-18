# packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.ts#AutoMovieMotionHumanSecondary.breath

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.ts#AutoMovieMotionHumanSecondary.breath

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.ts#AutoMovieMotionHumanSecondary.breath #a0ca09a Opened the method, admitBreathLayer.ts, prepareBreath.ts, admitExertion.ts, prepareExertion.ts and prepareFilmLayer.ts. -->

Motion primitive declaring a breathing layer, returning `IAutoMovieResult<IAutoMovieMotionHumanLayerBreath, IAutoMovieMotionError, IAutoMovieMotionHumanLayerBreath | null>`. It calls `packages/motions/src/internal/motion-compiler/film/layers/admitBreathLayer.ts#admitBreathLayer`, which admits the rate and bouts and returns the options tagged `breath`, dropping refused bouts.

Admission runs `packages/motions/src/internal/performance-breath/prepareBreath.ts#prepareBreath` and `packages/motions/src/internal/performance-breath/prepare-breath/admitExertion.ts#admitExertion`, whose bout envelope from `packages/motions/src/internal/performance-breath/prepare-breath/prepareExertion.ts#prepareExertion` depends on the declared bouts alone and is discarded. The breathing keys are computed later by the compiler, when `packages/motions/src/internal/motion-compiler/film/layers/prepareFilmLayer.ts#prepareFilmLayer` turns the declaration into a layer with the performer's seeded rate and window.
