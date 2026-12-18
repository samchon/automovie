# packages/motions/src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.swarm

## @evidence ../../../../../../packages/motions/src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.swarm

Motion primitive for an insect swarm. Its input type has no alignment zone; the function forwards it unchanged.

It calls `packages/motions/src/primitives/entity/animal/AutoMovieMotionFlock.ts#AutoMovieMotionFlock.plan`, the declaration builder for steered groups. The swarm's motion is the compiler's, and `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` dispatches it to `packages/motions/src/internal/motion-compiler/movement/group/prepareSteeredGroup.ts#prepareSteeredGroup`.
