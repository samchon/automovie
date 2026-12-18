# packages/motions/src/primitives/entity/prop/AutoMovieMotionCloth.ts#AutoMovieMotionCloth.capsuleExchange

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionCloth.ts#AutoMovieMotionCloth.capsuleExchange

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionCloth.ts#AutoMovieMotionCloth.capsuleExchange #bd29e68 Opened AutoMovieMotionCloth.ts and prepareMovements.ts. -->

Motion primitive for a capsule prop striking a pinned patch. It declares a `rigid` movement with the prop as one body starting at the patch's cue with its authored placement, velocity and optional spin, and the patch beside it.

It calls nothing. The two-way contact between cloth and capsule is solved by the Motion compiler; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `rigid` case yet.
