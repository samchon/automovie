# packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.offset

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.offset

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.offset #ef5339d Opened the method, prepareHumanFrameEntity.ts, readScatteredFrameTarget.ts and varyHumanOffset.ts. -->

Motion primitive for a place missed by a little. Given a frame target it returns a `scattered` target with a `deviation` scatter; the compiler draws the miss when `packages/motions/src/internal/reference-frames/prepareHumanFrameEntity.ts#prepareHumanFrameEntity` hands it to `packages/motions/src/internal/reference-frames/readScatteredFrameTarget.ts#readScatteredFrameTarget`, so it follows that place wherever it moves. Given an occurrence context instead, it returns the compiler kernel `packages/motions/src/internal/seeded-variation/varyHumanOffset.ts#varyHumanOffset`'s drawn offset and computes nothing itself.
