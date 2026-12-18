# packages/motions/src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.plan

## @evidence ../../../../../../packages/motions/src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.plan

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.plan #9f4cee4 Opened AutoMovieMotionFlock.ts and prepareMovements.ts. -->

Motion primitive for a flock, school or swarm over a film interval. It returns an `IAutoMovieMotionMovementGroup` with `steered` spacing that carries the authored members, zone radii, seed and window.

It calls nothing and moves no animal. Every heading and position is the Motion compiler's; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands this `steered` group, through `prepareGroupMovement`, to `packages/motions/src/internal/motion-compiler/movement/group/prepareSteeredGroup.ts#prepareSteeredGroup`, which steers the members by their zones.
