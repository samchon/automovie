# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.imprint

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.imprint

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.imprint #3948538 Opened AutoMovieMotionLegged.ts and prepareMovements.ts. -->

Motion primitive for footprints pressed by selected stances. It declares a `surface` movement whose `imprint` displacement names the source movement and the stance patches.

It calls nothing. Where each stance lands and how the mark deforms the ground are computed from the source's footfalls by the compiler; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `surface` case yet.
