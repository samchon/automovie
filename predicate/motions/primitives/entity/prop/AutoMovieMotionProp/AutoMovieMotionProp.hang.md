# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.hang

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.hang

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.hang #bc12316 Opened AutoMovieMotionProp.ts and prepareMovements.ts. -->

Motion primitive for a carrier hung at the hip. It declares a `mate` with a `hip` seat holding the wearer's profile and the authored hang.

It calls no function and takes no measure from the body. Placing the belt line clear of this pelvis is the compiler's computation; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` does not serve `mate` movements yet.
