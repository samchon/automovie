# packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.accuracy

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.accuracy

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.accuracy #b705b7f Opened the method, measurePhaseLength.ts and varyHumanAccuracy.ts. -->

Motion primitive for a phase that stops on a target of a size. Given props alone it returns `IAutoMovieMotionHumanPhasesAimed`, travel and width tagged `aimed`; the compiler's `packages/motions/src/internal/phase-clock/measurePhaseLength.ts#measurePhaseLength` measures the travel and times it. Given an occurrence context too, it returns the duration and scatter from the compiler's own kernel `packages/motions/src/internal/seeded-variation/varyHumanAccuracy.ts#varyHumanAccuracy` and computes nothing itself.
