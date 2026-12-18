# packages/motions/src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.birds

## @evidence ../../../../../../packages/motions/src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.birds

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.birds #3bf0758 Opened AutoMovieMotionFlock.ts and prepareMovements.ts. -->

Motion primitive for birds following a guide. It passes the guide's course as the steering `goal`, with the guide's interval as the flock's.

It calls `packages/motions/src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.plan`, which builds the steered group declaration. Following the guide is computed by the Motion compiler, whose `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands a `steered` group, through `prepareGroupMovement`, to `packages/motions/src/internal/motion-compiler/movement/group/prepareSteeredGroup.ts#prepareSteeredGroup`.
