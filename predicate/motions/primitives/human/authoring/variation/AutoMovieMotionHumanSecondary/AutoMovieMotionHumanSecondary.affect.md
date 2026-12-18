# packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.ts#AutoMovieMotionHumanSecondary.affect

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.ts#AutoMovieMotionHumanSecondary.affect

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.ts#AutoMovieMotionHumanSecondary.affect #92a7d88 Opened the method, admitAffectLayer.ts, admitAffectPulses.ts and prepareFilmLayer.ts. -->

Motion primitive declaring shown affect. It fills each display's duration and pulses from the `AFFECT_DISPLAYS` data, sets an absent amplitude to 1 and returns `IAutoMovieResult<IAutoMovieMotionHumanLayerAffect, IAutoMovieMotionError, IAutoMovieMotionHumanLayerAffect | null>` from `packages/motions/src/internal/motion-compiler/film/affect/admitAffectLayer.ts#admitAffectLayer`.

That admission checks each display's numbers and key order with `packages/motions/src/internal/motion-compiler/film/affect/admitAffectPulses.ts#admitAffectPulses`. Laying the pulses as joint motion, including the scheduled film second, belongs to the compiler, through the `affect` case of `packages/motions/src/internal/motion-compiler/film/layers/prepareFilmLayer.ts#prepareFilmLayer`.
