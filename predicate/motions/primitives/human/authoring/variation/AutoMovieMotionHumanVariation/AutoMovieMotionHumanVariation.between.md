# packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.between

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.between

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.between #531ff82 Opened the method, settleHumanQuantity.ts and drawHumanVariationBetween.ts. -->

Motion primitive for a quantity between two authored bounds. Given props alone it returns `IAutoMovieMotionHumanQuantityBetween`, the props tagged `between`, and calls nothing; the compiler draws it where `packages/motions/src/internal/seeded-variation/settleHumanQuantity.ts#settleHumanQuantity` hands this tag to the kernel `packages/motions/src/internal/seeded-variation/drawHumanVariationBetween.ts#drawHumanVariationBetween`. Given an occurrence context too, it returns that kernel's result directly and computes nothing itself.
