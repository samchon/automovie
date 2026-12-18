# packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.choice

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.choice

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.choice #998b94e Opened the method, settleHumanQuantity.ts and chooseHumanVariation.ts. -->

Motion primitive for weighted options. Given props alone it returns `IAutoMovieMotionHumanQuantityChoice`, the key, options and source tagged `choice`, and calls nothing; the compiler picks one per occurrence through the `choice` case of `packages/motions/src/internal/seeded-variation/settleHumanQuantity.ts#settleHumanQuantity`. Given an occurrence context too, it returns the pick of the compiler's own kernel `packages/motions/src/internal/seeded-variation/chooseHumanVariation.ts#chooseHumanVariation` and computes nothing itself.
