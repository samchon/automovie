# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.swim

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.swim

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.swim #97869f9 Read the method, aquaticSwim, SURFACE_SWIM_CUTS and prepareBuiltinMotion. -->

Motion template for any surface stroke. It renames the authored kind and count and calls `packages/motions/src/internal/aquatic/aquaticSwim.ts#aquaticSwim`, which declares one `swim` operand, gives the only phase the duration of that operation and attaches the stored `SURFACE_SWIM_CUTS`. The composition is built once by `AutoMovieMotionCompiler.human` through `prepareBuiltinMotion`; stroke cadence and the body in the water are computed by the compiler's swim timing and service.
