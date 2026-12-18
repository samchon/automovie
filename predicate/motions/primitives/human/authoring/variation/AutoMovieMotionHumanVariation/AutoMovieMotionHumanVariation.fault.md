# packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.fault

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.fault

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.fault #a8c278b Opened the method and settleHumanQuantity.ts. -->

Motion primitive declaring how strongly a fault shows. It returns `IAutoMovieMotionHumanQuantityFault`, the key and discipline or skill tagged `fault`. The strength from 0 to 1 is a compiler draw: `packages/motions/src/internal/seeded-variation/settleHumanQuantity.ts#settleHumanQuantity` sends the tag to `varyHumanFault`.
