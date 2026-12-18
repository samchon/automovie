# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fracture

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fracture

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fracture #9e7ca36 Opened AutoMovieMotionProp.ts and prepareMovements.ts. -->

Motion primitive for breaking a prop where it stands. It declares a `rigid` movement with no bodies and a break whose pieces are held.

It calls the file's private `broken`, which gathers source, cue and partition. Cutting the hull into pieces and placing them is the compiler's; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `rigid` case yet.
