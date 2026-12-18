# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.wear

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.wear

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.wear #1355240 Opened AutoMovieMotionProp.ts and prepareMovements.ts. -->

Motion primitive for armor or clothing riding a body segment. It declares a `mate` with a `segment` seat of the authored piece and bone.

It calls nothing. Following the bone, and closing gauntlet fingers with the hand, are computed by the compiler; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `mate` case yet.
