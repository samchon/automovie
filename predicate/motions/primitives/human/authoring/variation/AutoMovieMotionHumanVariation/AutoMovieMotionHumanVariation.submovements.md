# packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.submovements

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.submovements

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.submovements #91cc937 Opened the method and varyHumanSubmovements.ts. -->

Motion primitive for the strokes of an aimed movement. It returns `IAutoMovieResult<IAutoMovieMotionHumanVariation.IMovement, IAutoMovieMotionError, null>` by forwarding the context and props to the compiler's own kernel `packages/motions/src/internal/seeded-variation/varyHumanSubmovements.ts#varyHumanSubmovements`, which admits the movement and splits it into timed correction strokes at the performer's skill. The primitive computes nothing.
