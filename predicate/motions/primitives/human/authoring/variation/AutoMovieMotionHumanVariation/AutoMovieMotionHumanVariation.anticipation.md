# packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.anticipation

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.anticipation

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.anticipation #6908b68 Opened the method, settleHumanQuantity.ts and varyHumanAnticipation.ts. -->

Motion primitive for how early a performer prepares. Given props alone it returns `IAutoMovieMotionHumanQuantityAnticipation`, the props tagged `anticipation`, and calls nothing; the compiler settles the seconds through `packages/motions/src/internal/seeded-variation/settleHumanQuantity.ts#settleHumanQuantity`. Given an occurrence context too, it returns the compiler's own kernel `packages/motions/src/internal/seeded-variation/varyHumanAnticipation.ts#varyHumanAnticipation`'s leads and computes nothing itself.
