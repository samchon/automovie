# packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.quantity

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.quantity

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.quantity #51803fc Opened the method, settleHumanQuantity.ts and varyHumanQuantity.ts. -->

Motion primitive for a skill-ranged quantity. Given props alone it returns `IAutoMovieMotionHumanPhasesRanged`, the props tagged `range`, and calls nothing; the number is drawn at the performer's skill by the compiler in `packages/motions/src/internal/seeded-variation/settleHumanQuantity.ts#settleHumanQuantity`. Given an occurrence context too, it returns `IAutoMovieMotionHumanVariation.IQuantified` from the compiler's own kernel `packages/motions/src/internal/seeded-variation/varyHumanQuantity.ts#varyHumanQuantity`, and computes nothing itself.
