# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureSeparate

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureSeparate

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureSeparate #4afc41b Opened AutoMovieMotionProp.ts and prepareMovements.ts. -->

Motion primitive for a break whose pieces fly off at authored horizontal rates. It adds those rates to the break, with the floor plane and end.

It calls `broken` and `level`, the file's private declaration helpers. The pieces' flight is computed by the compiler; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` currently has no `rigid` service.
