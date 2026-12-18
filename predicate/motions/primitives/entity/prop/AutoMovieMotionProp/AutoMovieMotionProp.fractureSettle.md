# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureSettle

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureSettle

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureSettle #98f4deb Opened AutoMovieMotionProp.ts and prepareMovements.ts. -->

Motion primitive for pieces that come to rest where they meet the floor. Its input omits friction, so the floor plane lets the pieces stay where they land.

It calls `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureFall`, a declaration builder. Settling is the compiler's computation, and `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` does not serve `rigid` yet.
