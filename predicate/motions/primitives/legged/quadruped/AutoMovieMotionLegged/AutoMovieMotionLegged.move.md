# packages/motions/src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.move

## @evidence ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.move

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/legged/quadruped/AutoMovieMotionLegged.ts#AutoMovieMotionLegged.move #7086f46 Opened AutoMovieMotionLegged.ts and prepareMovements.ts. -->

Motion primitive for a legged entity moving along a trajectory with planted stances. It tags the authored entity, gait, neck, tail, lean and ground settings `legged`.

It calls no function and fits no body. Root height, planted feet, head nod and tail trail are compiler work, and `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands this movement to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`, which plans the footfalls and stands the entity on them through the compiled gait and fit.
