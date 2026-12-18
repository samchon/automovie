# packages/motions/src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.school

## @evidence ../../../../../../packages/motions/src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.school

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.school #fb5a392 Opened AutoMovieMotionFlock.ts and prepareMovements.ts. -->

Motion primitive for a fish school between two water depths. It renames the authored `bottom` and `surface` to the steering floor and ceiling.

Its single call, `packages/motions/src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.plan`, builds the group declaration. Containment and schooling are solved by the Motion compiler; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` serves it: a `steered` group goes to `packages/motions/src/internal/motion-compiler/movement/group/prepareSteeredGroup.ts#prepareSteeredGroup`.
