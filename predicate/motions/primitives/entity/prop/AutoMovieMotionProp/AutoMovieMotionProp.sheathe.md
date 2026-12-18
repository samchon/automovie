# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.sheathe

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.sheathe

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.sheathe #6623ef3 Opened AutoMovieMotionProp.ts and prepareMovements.ts. -->

Motion primitive for a blade seated in its carrier. It declares a `mate` movement with a `socket` seat naming the carrier, the blade and the authored sheath parameters.

It calls nothing. The seating transform and drawing line are computed by the compiler from the two sheets; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `mate` case yet.
