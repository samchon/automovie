# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureFall

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureFall

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureFall #18d0f11 Opened AutoMovieMotionProp.ts and prepareMovements.ts. -->

Motion primitive for a break whose pieces drop from rest. It adds the authored floor as a level plane and sets the last film second.

It calls the private builders `broken` and `level` in the same file, both declarations. The fall, landing and sliding of the pieces are computed by the Motion compiler, whose `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `rigid` movements today.
