# packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.transport

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.transport

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.transport #9fd9368 Opened the method, measurePhaseLength.ts and varyHumanTransport.ts. -->

Motion primitive for a phase of movement through free space. Given props alone it returns `IAutoMovieMotionHumanPhasesTransport`, the travel tagged `transport`; the compiler's `packages/motions/src/internal/phase-clock/measurePhaseLength.ts#measurePhaseLength` measures the travel and times it. Given an occurrence context too, it returns the result of the compiler's own kernel `packages/motions/src/internal/seeded-variation/varyHumanTransport.ts#varyHumanTransport` and computes nothing itself.
