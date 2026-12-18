# packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.reaction

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.reaction

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.reaction #d4e84fc Opened the method, settleHumanQuantity.ts and varyHumanReaction.ts. -->

Motion primitive for a reaction delay. Given props alone it returns `IAutoMovieMotionHumanQuantityReaction`, sense and stimulus tagged `latency`, and calls nothing; the compiler draws the latency in `packages/motions/src/internal/seeded-variation/settleHumanQuantity.ts#settleHumanQuantity`. Given an occurrence context too, it returns the delay of the compiler's own kernel `packages/motions/src/internal/seeded-variation/varyHumanReaction.ts#varyHumanReaction` and computes nothing itself.
