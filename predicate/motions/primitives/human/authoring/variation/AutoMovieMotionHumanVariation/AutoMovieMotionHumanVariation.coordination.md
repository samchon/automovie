# packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.coordination

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.coordination

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.coordination #ed519b1 Opened the method and varyHumanCoordination.ts. -->

Motion primitive for how a chain of segments is recruited. It returns `IAutoMovieResult<IAutoMovieMotionHumanVariation.ICoordinated, IAutoMovieMotionError, null>` by forwarding to the compiler's own kernel `packages/motions/src/internal/seeded-variation/varyHumanCoordination.ts#varyHumanCoordination`, which admits the chain and derives each segment's gain and delay and the coupling at the performer's skill. The primitive computes nothing.
