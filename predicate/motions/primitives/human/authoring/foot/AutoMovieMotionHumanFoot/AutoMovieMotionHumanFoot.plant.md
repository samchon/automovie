# packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.plant

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.plant

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanFoot.ts#AutoMovieMotionHumanFoot.plant #55b3d33 Read the whole method. -->

Motion primitive. It declares a planted foot: it returns an `IAutoMovieMotionHumanPartFootPlant` with the tag `footPlant` and the caller's `props` unchanged. It calls no function and computes no value. The motion compiler resolves where the sole bears, the turns about that point and any pressing: `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` dispatches `footPlant` to `packages/motions/src/internal/foot/footPlant.ts#footPlant`.
