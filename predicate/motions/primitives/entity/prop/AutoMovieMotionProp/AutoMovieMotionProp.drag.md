# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.drag

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.drag

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.drag #3884ee5 Opened AutoMovieMotionProp.ts and prepareMovements.ts. -->

Motion primitive for a wheelless load dragged behind a moving entity. It tags the authored hitch and load `drawn`.

It calls nothing. The trailing path of the load is computed by the Motion compiler; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses a `drawn` movement today.
